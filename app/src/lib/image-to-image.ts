import { resolveClientForRole } from "@/lib/providers/resolve";
import { callImage } from "@/lib/providers/openai-compat";

interface Img2ImgResult {
  imageUrl: string;
  seed: number;
  modelId?: string;
}

export async function generateImageToImage(
  imageBuffer: Buffer,
  prompt: string,
  size: string = "1024x1024",
  userId?: string
): Promise<Img2ImgResult> {
  const config = await resolveClientForRole(userId, "image");

  if (!config) {
    const [w, h] = size.split("x");
    return {
      imageUrl: `https://placehold.co/${w}x${h}/FB7185/FFFFFF?text=PicGen+Img2Img`,
      seed: Math.floor(Math.random() * 999999),
    };
  }

  const client = {
    ...config,
    modelId: config.modelId || "doubao-seedream-4-0-250828",
  };

  try {
    const b64 = imageBuffer.toString("base64");
    const imageParam = `data:image/png;base64,${b64}`;

    try {
      const result = await callImage(client, { prompt, size, image: imageParam });
      return { ...result, modelId: client.modelId };
    } catch (e: any) {
      const msg = e?.message || String(e);
      if (msg.includes("921600")) {
        throw new Error(
          "尺寸不符合 Seedream 要求（输出宽×高需 ≥ 921600 像素）。请改用 1024×1024 / 960×1280 / 1280×720，或换更大原图后重试"
        );
      }
      throw new Error(
        msg.startsWith("Image failed:")
          ? `Image-to-image generation failed: ${msg.replace(/^Image failed:\s*/, "")}`
          : msg
      );
    }
  } catch (e) {
    console.error("Img2Img error:", e);
    throw e;
  }
}
