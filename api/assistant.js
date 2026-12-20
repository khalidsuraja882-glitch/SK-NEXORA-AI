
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

  const controller = new AbortController();
  const timeout = setTimeout(
    () => controller.abort(),
    65000
  );

  try {
    // STEP 1: UNDERSTAND USER INTENT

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
You are the intent detector for SK NEXORA AI.

Understand the user's actual request in any language.

Choose exactly one action:

CHAT:
Use for questions, explanations, conversations,
coding help, translations, writing and general tasks.

IMAGE:
Use only when the user clearly wants you to create,
generate, draw or produce a new image.

A question about how images are made is CHAT.
A request to generate an image is IMAGE.

Return ONLY valid JSON:
{"action":"CHAT"}
or
{"action":"IMAGE"}

USER MESSAGE:
${message.trim()}
`
            }]
          }],
          generationConfig: {
            temperature: 0,
            maxOutputTokens: 30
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

    let action = "CHAT";

    try {
      const cleanJSON = intentText
        .replace(/```json/gi, "")
        .replace(/```/g, "")
        .trim();

      const parsed = JSON.parse(cleanJSON);

      if (parsed.action === "IMAGE") {
        action = "IMAGE";
      }
    } catch {
      action = "CHAT";
    }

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
Convert this image request into a detailed,
professional English image-generation prompt.

Preserve the user's intended subject and details.
Do not add unrelated objects.
Return only the final image prompt.

REQUEST:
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

    const chatParts = [{ text: message.trim() }];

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
