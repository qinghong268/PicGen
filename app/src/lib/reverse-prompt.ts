import { resolveProviderForRole, envArkFallback, pickClientConfig } from "@/lib/providers/resolve";
import { callVision } from "@/lib/providers/openai-compat";

interface ReversePromptResult {
  style: string; // e.g. "minimalist product photography"
  composition: string; // e.g. "centered subject, negative space, soft shadow"
  colors: string; // e.g. "#F5F0E8 cream, #2C3E50 navy, #E8B4B8 rose"
  prompt: string; // Full SD prompt
}

function getMockResult(_imageUrl?: string): ReversePromptResult {
  return {
    style: "专业产品摄影风格 — 居中构图、柔和定向光、高调浅景深",
    composition:
      "主体居中占据 60% 画面，四周留白不少于 30%，左上方 45° 柔和自然光，背景虚化 f/2.8 等效，前景轻微暗角",
    colors:
      "#F5F0E8 奶油白（背景）、#2C3E50 深灰蓝（阴影/文字区）、#E8B4B8 灰粉（点缀色）、#A8D8EA 浅蓝灰（辅助色）",
    prompt:
      "Professional product photography, centered subject on clean cream background, soft directional studio lighting from 45-degree left, shallow depth of field f/2.8, cream and charcoal palette, clean minimal composition, 4k high resolution, commercial quality",
  };
}

export async function reversePrompt(
  imageUrl: string,
  userId?: string
): Promise<ReversePromptResult> {
  const resolved = userId ? await resolveProviderForRole(userId, "vision") : null;
  const config = pickClientConfig(resolved, envArkFallback("vision"));

  if (!config?.apiKey) {
    return getMockResult(imageUrl);
  }

  // Env path: keep legacy guard (only call when model id looks like vision)
  if (!resolved) {
    const isVisionModel = (config.modelId || "").toLowerCase().includes("vision");
    if (!isVisionModel) return getMockResult(imageUrl);
  }

  try {
    const content = await callVision(config, {
      imageUrl,
      prompt:
        "分析这张图片，返回如下 JSON（用中文描述）：style（摄影/电影/插画等风格类型，含构图特点）、composition（构图方式、光线、景深，用中文描述）、colors（4 组 hex 色值 + 中文色名 + 在画面中的用途）、prompt（1 段 50-100 词的 Stable Diffusion 英文 prompt，用于复现此风格）。只输出 JSON，不要其他文字。",
      max_tokens: 600,
      temperature: 0.3,
    });

    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }

    return { style: content.slice(0, 100), composition: "", colors: "", prompt: content.slice(0, 300) };
  } catch (e) {
    console.error("Reverse prompt error:", e);
    return getMockResult(imageUrl);
  }
}
