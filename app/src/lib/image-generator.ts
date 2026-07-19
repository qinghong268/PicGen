import { resolveClientForRole } from "@/lib/providers/resolve";
import { callImage } from "@/lib/providers/openai-compat";

interface GenerateResult {
  imageUrl: string;
  seed: number;
  modelId?: string;
}

export async function generateImage(
  prompt: string,
  size: string = "1024x1024",
  userId?: string
): Promise<GenerateResult> {
  const config = await resolveClientForRole(userId, "image");

  if (!config) {
    const mockSeed = Math.floor(Math.random() * 999999);
    const [w, h] = size.split("x");
    return {
      imageUrl: `https://placehold.co/${w}x${h}/4F46E5/FFFFFF?text=PicGen+Demo`,
      seed: mockSeed,
    };
  }

  const client = {
    ...config,
    modelId: config.modelId || "doubao-seedream-4-0-250828",
  };

  try {
    const result = await callImage(client, { prompt, size });
    return { ...result, modelId: client.modelId };
  } catch (e) {
    console.error("Generate image error:", e);
    throw e;
  }
}
