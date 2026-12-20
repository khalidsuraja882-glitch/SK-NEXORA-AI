
export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({
      error: "Method not allowed."
    });
  }

  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
  const apiToken = process.env.CLOUDFLARE_API_TOKEN;

  if (!accountId || !apiToken) {
    return res.status(500).json({
      error: "Cloudflare API configuration is missing."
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

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 55000);

  try {
    const response = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run/@cf/black-forest-labs/flux-1-schnell`,
      {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${apiToken}`,
          "Content-Type": "application/json"
        },
        signal: controller.signal,
        body: JSON.stringify({
          prompt: prompt.trim(),
          steps: 4
        })
      }
    );

    const data = await response.json().catch(() => ({}));

    if (!response.ok || !data.success) {
      console.error("[NEXORA CLOUDFLARE IMAGE]", response.status, data.errors);

      return res.status(502).json({
        error:
          data.errors?.[0]?.message ||
          "Cloudflare image generation failed."
      });
    }

    const image = data.result?.image;

    if (!image) {
      return res.status(502).json({
        error: "Cloudflare did not return an image. Please try again."
      });
    }

    return res.status(200).json({
      success: true,
      image,
      mimeType: "image/jpeg"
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
