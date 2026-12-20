
export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({
      error: "Method not allowed."
    });
  }

  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
  const apiToken = process.env.CLOUDFLARE_API_TOKEN;
  const geminiKey = process.env.GEMINI_API_KEY;

  if (!accountId || !apiToken || !geminiKey) {
    return res.status(500).json({
      error: "AI image configuration is missing."
    });
  }

  const { prompt } = req.body || {};

  if (typeof prompt !== "string" || !prompt.trim()) {
    return res.status(400).json({
      error: "Please describe the image you want."
    });
  }

  if (prompt.trim().length > 2048) {
    return res.status(400).json({
      error: "Image description must not exceed 2048 characters."
    });
  }

  try {
    // =====================================
    // STEP 1: UNDERSTAND USER REQUEST
    // =====================================

    const understandResponse = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiKey}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        signal: AbortSignal.timeout(20000),
        body: JSON.stringify({
          contents: [
            {
              role: "user",
              parts: [
                {
                  text: `
You are the professional AI image prompt engineer
for SK NEXORA AI.

Your job is to understand the user's image request
in ANY language, including Hausa, English, Arabic,
French, Spanish and other languages.

Understand the actual meaning of the request.
Do not simply translate the user's words.

Create a detailed, professional English image prompt
that accurately describes the image the user wants.

Consider:
- Main subject and important objects
- Appearance and environment
- Background and surroundings
- Lighting and atmosphere
- Camera angle and composition
- Colors and visual details
- Artistic style and image quality

IMPORTANT RULES:
- Preserve the user's original intention.
- Do not add unrelated objects or characters.
- Do not change the requested subject.
- Do not invent text, logos or watermarks.
- Make reasonable creative decisions when details
  are missing.
- Return ONLY the final English image prompt.
- Do not explain your answer.
- Do not use quotation marks around the prompt.

USER REQUEST:
${prompt.trim()}
`
                }
              ]
            }
          ],
          generationConfig: {
            temperature: 0.4,
            maxOutputTokens: 700
          }
        })
      }
    );

    const understandData = await understandResponse.json()
      .catch(() => ({}));

    if (!understandResponse.ok) {
      console.error(
        "[NEXORA GEMINI ERROR]",
        understandResponse.status,
        understandData
      );

      return res.status(502).json({
        error: "AI could not understand the image request. Please try again."
      });
    }

    const enhancedPrompt =
      understandData.candidates?.[0]?.content?.parts
        ?.map(part => part.text || "")
        .join("")
        .trim();

    if (!enhancedPrompt) {
      return res.status(502).json({
        error: "AI could not prepare the image description."
      });
    }

    // =====================================
    // STEP 2: GENERATE IMAGE WITH FLUX
    // =====================================

    const imageResponse = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run/@cf/black-forest-labs/flux-1-schnell`,
      {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${apiToken}`,
          "Content-Type": "application/json"
        },
        signal: AbortSignal.timeout(50000),
        body: JSON.stringify({
          prompt: enhancedPrompt.slice(0, 2048),
          steps: 4
        })
      }
    );

    const imageData = await imageResponse.json()
      .catch(() => ({}));

    if (!imageResponse.ok || !imageData.success) {
      console.error(
        "[NEXORA CLOUDFLARE ERROR]",
        imageResponse.status,
        imageData.errors
      );

      return res.status(502).json({
        error:
          imageData.errors?.[0]?.message ||
          "Image generation failed. Please try again."
      });
    }

    const image = imageData.result?.image;

    if (!image) {
      return res.status(502).json({
        error: "Cloudflare did not return an image."
      });
    }

    // =====================================
    // STEP 3: RETURN GENERATED IMAGE
    // =====================================

    return res.status(200).json({
      success: true,
      image,
      mimeType: "image/jpeg"
    });

  } catch (error) {
    console.error(
      "[NEXORA IMAGE ERROR]",
      error.message
    );

    if (error.name === "TimeoutError" ||
        error.name === "AbortError") {
      return res.status(504).json({
        error: "AI request took too long. Please try again."
      });
    }

    return res.status(500).json({
      error: "Unable to generate image."
    });
  }
}
