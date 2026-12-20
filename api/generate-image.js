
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

  const { prompt } = req.body || {};

  if (typeof prompt !== "string" || !prompt.trim()) {
    return res.status(400).json({
      error: "Please describe the image you want."
    });
  }

  if (prompt.length > 4000) {
    return res.status(400).json({
      error: "Image description is too long."
    });
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 55000);

  try {
    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image:generateContent",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey
        },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [{
            role: "user",
            parts: [{
              text: `Generate an actual image based on this description: ${prompt.trim()}`
            }]
          }],
          generationConfig: {
            responseModalities: ["TEXT", "IMAGE"]
          }
        })
      }
    );

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      console.error("[NEXORA IMAGE]", response.status, data.error);

      return res.status(502).json({
        error: data.error?.message || "Image generation failed."
      });
    }

    const parts = data.candidates?.[0]?.content?.parts || [];

    const imagePart = parts.find(
      part => part.inlineData?.data || part.inline_data?.data
    );

    if (!imagePart) {
      return res.status(502).json({
        error: "Gemini did not return an image. Please try another prompt."
      });
    }

    const imageData =
      imagePart.inlineData || imagePart.inline_data;

    return res.status(200).json({
      success: true,
      image: imageData.data,
      mimeType: imageData.mimeType || imageData.mime_type || "image/png"
    });

  } catch (error) {
    console.error("[NEXORA IMAGE ERROR]", error.message);

    if (error.name === "AbortError") {
      return res.status(504).json({
        error: "Image generation took too long. Please try again."
      });
    }

    return res.status(500).json({
      error: "Unable to generate image."
    });

  } finally {
    clearTimeout(timeout);
  }
}
