import type { ClientConfig } from "@/lib/providers/resolve";

function baseUrlOf(config: ClientConfig): string {
  const raw =
    config.baseUrl ||
    (config.type === "volcengine_ark"
      ? "https://ark.cn-beijing.volces.com/api/v3"
      : "https://api.openai.com/v1");
  return raw.replace(/\/$/, "");
}

type ChatMessage =
  | { role: string; content: string }
  | {
      role: string;
      content: Array<
        | { type: "text"; text: string }
        | { type: "image_url"; image_url: { url: string } }
      >;
    };

export async function callChat(
  config: ClientConfig,
  opts: {
    messages: ChatMessage[];
    max_tokens?: number;
    temperature?: number;
  }
): Promise<string> {
  const res = await fetch(`${baseUrlOf(config)}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${config.apiKey}`,
    },
    body: JSON.stringify({
      model: config.modelId,
      messages: opts.messages,
      max_tokens: opts.max_tokens ?? 200,
      temperature: opts.temperature ?? 0.7,
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Chat failed: ${res.status} ${errText}`);
  }

  const data = await res.json();
  return (data.choices?.[0]?.message?.content || "").trim();
}

export async function callVision(
  config: ClientConfig,
  opts: { imageUrl: string; prompt: string; max_tokens?: number; temperature?: number }
): Promise<string> {
  return callChat(config, {
    messages: [
      {
        role: "user",
        content: [
          { type: "image_url", image_url: { url: opts.imageUrl } },
          { type: "text", text: opts.prompt },
        ],
      },
    ],
    max_tokens: opts.max_tokens ?? 600,
    temperature: opts.temperature ?? 0.3,
  });
}

export async function callImage(
  config: ClientConfig,
  opts: { prompt: string; size?: string; image?: string }
): Promise<{ imageUrl: string; seed: number }> {
  const body: Record<string, unknown> = {
    model: config.modelId,
    prompt: opts.prompt,
    n: 1,
    size: opts.size || "1024x1024",
    response_format: "url",
  };
  if (opts.image) body.image = opts.image;

  const res = await fetch(`${baseUrlOf(config)}/images/generations`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${config.apiKey}`,
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Image failed: ${res.status} ${errText}`);
  }

  const data = await res.json();
  const imageUrl = data.data?.[0]?.url || "";
  const seed = data.data?.[0]?.seed || Math.floor(Math.random() * 999999);
  if (!imageUrl) throw new Error("No image URL in response");
  return { imageUrl, seed };
}
