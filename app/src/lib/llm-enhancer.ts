import { resolveClientForRole } from "@/lib/providers/resolve";
import { callChat } from "@/lib/providers/openai-compat";

export async function enhancePrompt(
  keyword: string,
  style: string,
  userId?: string
): Promise<string> {
  const mock = `${style}, high quality, professional composition, vibrant colors, 4k resolution, trending on artstation, ${keyword}`;
  const softFail = `${style}, ${keyword}, high quality, 4k, professional`;

  const config = await resolveClientForRole(userId, "chat");
  if (!config) return mock;

  const client = {
    ...config,
    modelId: config.modelId || "doubao-seed-2-0-mini-260428",
  };

  try {
    const systemPrompt = `You are a professional AI image prompt engineer. Given a keyword/topic and a visual style, create a detailed English Stable Diffusion prompt (50-100 words). Include: composition, lighting, color palette, mood, camera angle, and quality tags. Output ONLY the prompt, no explanation.`;
    const userPrompt = `Style: ${style}\nTopic/Keyword: ${keyword}\n\nCreate a detailed image generation prompt.`;

    const content = await callChat(client, {
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      max_tokens: 200,
      temperature: 0.7,
    });
    return content || softFail;
  } catch (e) {
    console.error("LLM enhance error:", e);
    return softFail;
  }
}

export interface EnhanceResult {
  keyword: string;
  enhanced: string;
}
