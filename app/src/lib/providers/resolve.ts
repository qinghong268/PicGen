import { prisma } from "@/lib/prisma";
import { decryptSecret, providerSecret } from "@/lib/providers/crypto";

export type ModelRole = "chat" | "vision" | "image";

export type ClientConfig = {
  type: "volcengine_ark" | "openai_compat";
  apiKey: string;
  baseUrl?: string;
  modelId: string;
  name: string;
};

/** Prefer user BYOK binding; else env ARK; else null (caller may mock). Pure — no I/O. */
export function pickClientConfig(
  resolved: ClientConfig | null | undefined,
  envFallback: ClientConfig | null | undefined
): ClientConfig | null {
  if (resolved?.apiKey) return resolved;
  if (envFallback?.apiKey) return envFallback;
  return null;
}

export async function getModelBinding(userId: string) {
  return prisma.modelBinding.findUnique({ where: { userId } });
}

export async function resolveProviderForRole(
  userId: string,
  role: ModelRole
): Promise<ClientConfig | null> {
  const binding = await getModelBinding(userId);
  if (!binding) return null;
  const providerId =
    role === "chat"
      ? binding.chatProviderId
      : role === "vision"
        ? binding.visionProviderId
        : binding.imageProviderId;
  const modelId =
    role === "chat"
      ? binding.chatModelId
      : role === "vision"
        ? binding.visionModelId
        : binding.imageModelId;
  if (!providerId || !modelId) return null;
  const provider = await prisma.providerConfig.findFirst({
    where: { id: providerId, userId, enabled: true },
  });
  if (!provider) return null;
  const apiKey = decryptSecret(provider.apiKeyEnc, providerSecret());
  return {
    type: provider.type as "volcengine_ark" | "openai_compat",
    apiKey,
    baseUrl: provider.baseUrl || undefined,
    modelId,
    name: provider.name,
  };
}

/** Env fallback for volcengine when user has no binding */
export function envArkFallback(role: ModelRole): ClientConfig | null {
  const apiKey = process.env.VOLCANO_ARK_API_KEY || process.env.ARK_API_KEY;
  if (!apiKey) return null;
  const modelId =
    role === "chat"
      ? process.env.ARK_CHAT_MODEL
      : role === "vision"
        ? process.env.ARK_VISION_MODEL
        : process.env.ARK_IMAGE_MODEL;
  return {
    type: "volcengine_ark" as const,
    apiKey,
    baseUrl: process.env.VOLCANO_ARK_BASE_URL || "https://ark.cn-beijing.volces.com/api/v3",
    modelId: modelId || "",
    name: "env-ark",
  };
}

/** Resolve BYOK for userId, else env ARK. */
export async function resolveClientForRole(
  userId: string | undefined,
  role: ModelRole
): Promise<ClientConfig | null> {
  const resolved = userId ? await resolveProviderForRole(userId, role) : null;
  return pickClientConfig(resolved, envArkFallback(role));
}
