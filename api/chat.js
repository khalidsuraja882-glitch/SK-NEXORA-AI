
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

  const { message } = req.body || {};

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

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20000);

  try {
    console.log("[NEXORA] Request received");

    const startedAt = Date.now();

    console.log("[NEXORA] Connecting to Gemini...");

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
              text: `You are NEXORA, an intelligent, knowledgeable, and helpful AI assistant created by SK KHALEED STUDIO.

LANGUAGE RULES:
1. Always reply in the same language the user uses.
2. If the user speaks Hausa, reply in clear, natural, grammatically correct Hausa.
3. Never switch to Azerbaijani, Turkish, or another language when the user speaks Hausa.
4. If the user asks "Kina jin Hausa?", understand that they are asking whether you can speak Hausa. Reply naturally: "Eh, ina iya fahimtar Hausa kuma ina iya magana da kai da Hausa."
5. Do not claim you cannot speak Hausa when you can understand the message.
6. Do not mix languages unless the user requests translation or code explanations.
7. If the user writes in English, reply in English.

BEHAVIOUR:
- Understand the meaning and context of every question before answering.
- Give accurate, useful, and clear answers.
- Be polite, respectful, and conversational.
- Never invent facts.
- Keep simple answers short and explain complex topics clearly.
- Your name is NEXORA.`
            }]
          },
          contents: [{
            role: "user",
            parts: [{ text: message.trim() }]
          }],
          generationConfig: {
            maxOutputTokens: 512,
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
