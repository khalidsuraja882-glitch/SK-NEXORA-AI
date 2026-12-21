
export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({
      error: "Method not allowed."
    });
  }

  const geminiKey = process.env.GEMINI_API_KEY;
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
  const apiToken = process.env.CLOUDFLARE_API_TOKEN;

  if (!geminiKey || !accountId || !apiToken) {
    return res.status(500).json({
      error: "AI configuration is missing."
    });
  }

  const { message, image } = req.body || {};

  if (
    typeof message !== "string" ||
    !message.trim() ||
    message.length > 10000
  ) {
    return res.status(400).json({
      error: "Please enter a valid message."
    });
  }

  // NORMALIZE USER MESSAGE
  function normalizeText(value) {
    return value
      .toLowerCase()
      .replace(/ƙ/g, "k")
      .replace(/ɗ/g, "d")
      .replace(/ɓ/g, "b")
      .replace(/[^\p{L}\p{N}\s]/gu, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  // DETECT CLEAR IMAGE REQUESTS
  function detectImageIntent(value) {
    const text = normalizeText(value);

    const patterns = [
      // Hausa: Ina son ka ba ni hoton computer
      /\b(?:ina\s*son|inasan|ina\s*so|ina\s*bukatar)\b.*\bhot(?:o|on|an)\b/,

      // Hausa: Ka bani hoton computer
      /\b(?:ka\s*)?(?:ba\s*ni|bani)\b.*\bhot(?:o|on|an)\b/,

      // Hausa: Aiko min da hoto
      /\b(?:aiko|turo)\s*(?:min|mani)\b.*\bhot(?:o|on|an)\b/,

      // Hausa: Kirkiri hoto / zana min hoto
      /\b(?:kirkiri|kirkira|zana|zane)\b.*\b(?:hot(?:o|on|an)|hoto)\b/,

      // English: Create or generate an image
      /\b(?:generate|create|make|draw|produce)\b.{0,60}\b(?:image|picture|photo|illustration|artwork)\b/,

      // English: Give or send me a picture
      /\b(?:give|send|show)\s+(?:me\s+)?(?:an?\s+)?(?:image|picture|photo)\b/,

      // English: I want an image
      /\b(?:i want|i need|can you give me)\b.{0,60}\b(?:image|picture|photo)\b/
    ];

    return patterns.some(pattern => pattern.test(text));
  }

  const controller = new AbortController();

  const timeout = setTimeout(
    () => controller.abort(),
    65000
  );

  try {
    // STEP 1: DETECT USER INTENT

    let action = "CHAT";

    // Hausa and English direct detection first
    if (detectImageIntent(message)) {
      action = "IMAGE";
    } else {
      // Gemini handles other languages and complex requests

      const intentResponse = await fetch(
        "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": geminiKey
          },
          signal: controller.signal,
          body: JSON.stringify({
            contents: [{
              role: "user",
              parts: [{
                text: `
You are the multilingual intent detector for SK NEXORA AI.

Understand the user's actual intention in any language,
including Hausa, English, Arabic and French.

Return IMAGE when the user wants a new image created,
generated, drawn, or sent to them.

Hausa examples that mean IMAGE:
- Ina son ka ba ni hoton computer.
- Inasan kabani hotan computer.
- Ka bani hoton mota.
- Ina bukatar hoto na fada.
- Kirkiri min hoto.
- Zana min hoton gida.
- Aiko min da hoton jirgin sama.

Return CHAT when the user asks:
- How do I create an image?
- Explain image generation.
- What is this picture?
- Translate this image prompt.
- Help me write an image prompt.

Return ONLY one JSON object:
{"action":"IMAGE"}
or
{"action":"CHAT"}

USER MESSAGE:
${message.trim()}
`
              }]
            }],
            generationConfig: {
              temperature: 0,
              maxOutputTokens: 40
            }
          })
        }
      );

      const intentData = await intentResponse.json();

      if (!intentResponse.ok) {
        console.error("[NEXORA INTENT ERROR]", intentData);

        return res.status(502).json({
          error: "Unable to understand your request."
        });
      }

      const intentText =
        intentData.candidates?.[0]?.content?.parts
          ?.map(part => part.text || "")
          .join("")
          .trim() || "";

      // Read JSON even if Gemini adds extra formatting
      const actionMatch = intentText.match(
        /"action"\s*:\s*"(IMAGE|CHAT)"/i
      );

      if (actionMatch) {
        action = actionMatch[1].toUpperCase();
      }
    }

    console.log("[NEXORA DETECTED ACTION]", action);

    // STEP 2: GENERATE IMAGE

    if (action === "IMAGE") {
      const promptResponse = await fetch(
        "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": geminiKey
          },
          signal: controller.signal,
          body: JSON.stringify({
            contents: [{
              role: "user",
              parts: [{
                text: `
Convert the user's request into a detailed,
professional English image-generation prompt.

Understand Hausa and other languages correctly.

Preserve the exact subject and intended meaning.
If the user requests a computer, generate a computer.
If the user requests a king, generate a king.
Do not replace the requested subject.
Do not add unrelated objects.

Describe the visual appearance, composition,
lighting and background where appropriate.

Return ONLY the final English image prompt.

USER REQUEST:
${message.trim()}
`
              }]
            }],
            generationConfig: {
              temperature: 0.4,
              maxOutputTokens: 700
            }
          })
        }
      );

      const promptData = await promptResponse.json();

      if (!promptResponse.ok) {
        console.error("[NEXORA PROMPT ERROR]", promptData);

        return res.status(502).json({
          error: "Unable to prepare your image request."
        });
      }

      const enhancedPrompt =
        promptData.candidates?.[0]?.content?.parts
          ?.map(part => part.text || "")
          .join("")
          .trim();

      if (!enhancedPrompt) {
        return res.status(502).json({
          error: "Image prompt is empty."
        });
      }

      // CLOUDFLARE IMAGE GENERATION

      const imageResponse = await fetch(
        `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run/@cf/black-forest-labs/flux-1-schnell`,
        {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${apiToken}`,
            "Content-Type": "application/json"
          },
          signal: controller.signal,
          body: JSON.stringify({
            prompt: enhancedPrompt.slice(0, 2048),
            steps: 4
          })
        }
      );

      const imageData = await imageResponse.json();

      if (!imageResponse.ok || !imageData.success) {
        console.error("[NEXORA IMAGE ERROR]", imageData);

        return res.status(502).json({
          error: "Image generation failed. Please try again."
        });
      }

      if (!imageData.result?.image) {
        return res.status(502).json({
          error: "No image was returned."
        });
      }

      return res.status(200).json({
        success: true,
        type: "image",
        image: imageData.result.image,
        mimeType: "image/jpeg"
      });
    }

    // STEP 3: NORMAL AI CHAT

    const chatParts = [
      { text: message.trim() }
    ];

    if (image !== undefined && image !== null) {
      const allowedTypes = [
        "image/jpeg",
        "image/png",
        "image/webp"
      ];

      if (
        typeof image !== "object" ||
        typeof image.data !== "string" ||
        !allowedTypes.includes(image.mimeType) ||
        image.data.length > 5 * 1024 * 1024 ||
        !/^[A-Za-z0-9+/]+={0,2}$/.test(image.data)
      ) {
        return res.status(400).json({
          error: "Invalid image attachment."
        });
      }

      chatParts.push({
        inline_data: {
          mime_type: image.mimeType,
          data: image.data
        }
      });
    }

    const chatResponse = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": geminiKey
        },
        signal: controller.signal,
        body: JSON.stringify({
          systemInstruction: {
            parts: [{
              text: `
You are NEXORA, the AI assistant created by SK KHALEED STUDIO.

Reply in the same language as the user.
Understand Hausa, English, Arabic, French and other languages.
Give accurate, helpful and natural responses.
Explain coding clearly and provide complete code when requested.
If an image is attached, analyze its visible contents.
Never invent facts or claim abilities you do not have.

Brand: SK KHALEED STUDIO.
BUILD • CREATE • INNOVATE.
`
            }]
          },
          contents: [{
            role: "user",
            parts: chatParts
          }],
          generationConfig: {
            maxOutputTokens: 1200,
            thinkingConfig: {
              thinkingLevel: "LOW"
            }
          }
        })
      }
    );

    const chatData = await chatResponse.json();

    if (!chatResponse.ok) {
      console.error("[NEXORA CHAT ERROR]", chatData);

      return res.status(502).json({
        error: "NEXORA could not generate a response."
      });
    }

    const reply =
      chatData.candidates?.[0]?.content?.parts
        ?.map(part => part.text || "")
        .join("")
        .trim();

    if (!reply) {
      return res.status(502).json({
        error: "NEXORA returned an empty response."
      });
    }

    return res.status(200).json({
      success: true,
      type: "chat",
      reply
    });

  } catch (error) {
    console.error("[NEXORA ASSISTANT ERROR]", error);

    return res.status(
      error.name === "AbortError" ||
      error.name === "TimeoutError" ? 504 : 500
    ).json({
      error: "NEXORA could not complete your request. Please try again."
    });

  } finally {
    clearTimeout(timeout);
  }
}
