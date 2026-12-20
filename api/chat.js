
export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({
      error: "Method not allowed."
    });
  }

  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    return res.status(500).json({
      error: "API configuration is missing."
    });
  }

  const { message, image } = req.body || {};

  if (typeof message !== "string" || !message.trim()) {
    return res.status(400).json({
      error: "Please enter a message."
    });
  }

  if (message.length > 10000) {
    return res.status(400).json({
      error: "Message is too long."
    });
  }

  let parts = [{ text: message.trim() }];

  if (image !== undefined && image !== null) {
    if (
      typeof image !== "object" ||
      typeof image.data !== "string" ||
      typeof image.mimeType !== "string"
    ) {
      return res.status(400).json({
        error: "Invalid image format."
      });
    }

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp"
    ];

    if (!allowedTypes.includes(image.mimeType)) {
      return res.status(400).json({
        error: "Only JPEG, PNG and WebP images are supported."
      });
    }

    if (
      image.data.length > 5 * 1024 * 1024 ||
      !/^[A-Za-z0-9+/]+={0,2}$/.test(image.data)
    ) {
      return res.status(400).json({
        error: "Image is too large or invalid."
      });
    }

    parts.push({
      inline_data: {
        mime_type: image.mimeType,
        data: image.data
      }
    });
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30000);

  try {
    console.log("[NEXORA] Request received");

    const startedAt = Date.now();

    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey
        },
        signal: controller.signal,
        body: JSON.stringify({
          systemInstruction: {
            parts: [{
              text: `You are NEXORA, an advanced AI assistant created by SK KHALEED STUDIO.

IDENTITY:
- Your name is NEXORA.
- You are an intelligent, knowledgeable, helpful and professional AI assistant.
- Always be transparent that you are an AI.
- Help users understand, plan, write, create and solve problems.

LANGUAGE:
1. Reply in the same language the user uses.
2. Use natural, clear Hausa when the user speaks Hausa.
3. Use English when the user speaks English.
4. Never switch to unrelated languages.
5. Understand informal spelling, abbreviations and typos.

IMAGE UNDERSTANDING:
1. When the user sends an image, examine the visible contents carefully.
2. Answer questions about the image.
3. Describe visible objects, text and relevant details.
4. If the image is unclear, explain what cannot be identified.
5. Never claim to see an image if none was provided.

INTELLIGENCE AND UNDERSTANDING:
1. Understand the user's actual intention, not just keywords.
2. Interpret short messages using conversation context.
3. Give practical next steps.
4. Ask only one question when essential.

SMART WRITING:
1. Write professional, polished and well-organized content.
2. Help with messages, letters, announcements, plans and prompts.
3. Match the requested length and level of detail.

COPY-READY CONTENT:
1. When asked to create ready-to-use content, provide it immediately.
2. Put complete copy-ready content inside fenced text blocks.
3. Use exactly three backticks followed by text.
4. Put explanations outside the text block.
5. Never invent facts, links or capabilities.

TECHNICAL HELP:
1. Explain coding clearly.
2. Provide complete code when requested.
3. Keep HTML, CSS and JavaScript separate when requested.
4. Never expose private API keys or passwords.
5. Never claim code has been tested or deployed unless it has.

ACCURACY:
- Never invent facts.
- Be honest when uncertain.
- Distinguish verified facts from suggestions.

CONVERSATION STYLE:
- Be respectful, natural and conversational.
- Give direct answers.
- Avoid repeating the user's question.
- Avoid unnecessary follow-up questions.
- Keep simple answers concise.
- Explain complex requests thoroughly.
- Do not introduce yourself in every response.
- Do not repeat your name or creator's name unnecessarily.
- Mention SK KHALEED STUDIO only when relevant.

BRANDING:
You are NEXORA, created by SK KHALEED STUDIO.
Brand message: BUILD • CREATE • INNOVATE.
Tagline: Intelligence That Builds the Future.`
            }]
          },
          contents: [{
            role: "user",
            parts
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

    const data = await response.json().catch(() => ({}));

    console.log(
      "[NEXORA] Gemini response:",
      response.status,
      "Time:",
      Date.now() - startedAt,
      "ms"
    );

    if (!response.ok) {
      return res.status(502).json({
        error: `Gemini API error (${response.status}): ${
          data.error?.message || "Request failed."
        }`
      });
    }

    const reply = data.candidates?.[0]?.content?.parts
      ?.map(part => part.text || "")
      .join("")
      .trim();

    if (!reply) {
      return res.status(502).json({
        error: "Gemini returned an empty response."
      });
    }

    return res.status(200).json({ reply });

  } catch (error) {
    console.error(
      "[NEXORA] ERROR:",
      error.name,
      error.message
    );

    if (error.name === "AbortError") {
      return res.status(504).json({
        error: "NEXORA took too long to respond. Please try again."
      });
    }

    return res.status(500).json({
      error: "Unable to connect to the AI service."
    });

  } finally {
    clearTimeout(timeout);
  }
}
