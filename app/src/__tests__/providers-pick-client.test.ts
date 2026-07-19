import { pickClientConfig, type ClientConfig } from "@/lib/providers/resolve";

describe("pickClientConfig", () => {
  const byok: ClientConfig = {
    type: "openai_compat",
    apiKey: "sk-user",
    baseUrl: "https://api.deepseek.com/v1",
    modelId: "deepseek-chat",
    name: "my-deepseek",
  };

  const envArk: ClientConfig = {
    type: "volcengine_ark",
    apiKey: "ark-env",
    baseUrl: "https://ark.cn-beijing.volces.com/api/v3",
    modelId: "doubao-seed-2-0-mini",
    name: "env-ark",
  };

  it("prefers resolved BYOK over env fallback", () => {
    expect(pickClientConfig(byok, envArk)).toEqual(byok);
  });

  it("falls back to env when resolved is null", () => {
    expect(pickClientConfig(null, envArk)).toEqual(envArk);
  });

  it("returns null when neither has an apiKey", () => {
    expect(pickClientConfig(null, null)).toBeNull();
    expect(
      pickClientConfig(
        { ...byok, apiKey: "" },
        { ...envArk, apiKey: "" }
      )
    ).toBeNull();
  });

  it("skips resolved without apiKey and uses env", () => {
    expect(pickClientConfig({ ...byok, apiKey: "" }, envArk)).toEqual(envArk);
  });
});
