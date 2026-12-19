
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
              text: "You are NEXORA, an intelligent and helpful AI assistant. Reply in the same language as the user. Keep answers clear and concise."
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
