"use client";

import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useToast } from "@/components/ui/Toast";

type Provider = { id: string; name: string; type: string; baseUrl: string | null };
type CatalogItem = {
  id: string;
  label: string;
  providerType: string;
  role: string;
  modelId: string;
  defaultBaseUrl: string;
};

export default function ModelsSettingsPage() {
  const { status } = useSession();
  const router = useRouter();
  const { showToast } = useToast();
  const [providers, setProviders] = useState<Provider[]>([]);
  const [catalog, setCatalog] = useState<CatalogItem[]>([]);
  const [binding, setBinding] = useState<any>(null);
  const [form, setForm] = useState({
    name: "我的供应商",
    type: "openai_compat",
    apiKey: "",
    baseUrl: "https://api.deepseek.com/v1",
  });

  const load = () => {
    fetch("/api/settings/providers")
      .then((r) => r.json())
      .then((d) => {
        setProviders(d.providers || []);
        setCatalog(d.catalog || []);
        setBinding(d.binding);
      })
      .catch(() => {});
  };

  useEffect(() => {
    if (status === "unauthenticated") router.push("/login");
    if (status === "authenticated") load();
  }, [status, router]);

  const addProvider = async () => {
    const res = await fetch("/api/settings/providers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "addProvider", ...form }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "添加失败", "error");
      return;
    }
    showToast("已添加供应商", "success");
    setForm((f) => ({ ...f, apiKey: "" }));
    load();
  };

  const saveBinding = async (patch: Record<string, string | null>) => {
    const next = { ...binding, ...patch };
    const res = await fetch("/api/settings/providers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "saveBinding",
        chatProviderId: next?.chatProviderId,
        chatModelId: next?.chatModelId,
        visionProviderId: next?.visionProviderId,
        visionModelId: next?.visionModelId,
        imageProviderId: next?.imageProviderId,
        imageModelId: next?.imageModelId,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "保存失败", "error");
      return;
    }
    setBinding(data.binding);
    showToast("能力槽已保存", "success");
  };

  const applyCatalog = (item: CatalogItem) => {
    const provider = providers.find((p) => p.type === item.providerType) || providers[0];
    if (!provider) {
      showToast("请先添加对应类型的供应商", "error");
      return;
    }
    if (item.role === "chat") {
      saveBinding({ chatProviderId: provider.id, chatModelId: item.modelId });
    } else if (item.role === "vision") {
      saveBinding({ visionProviderId: provider.id, visionModelId: item.modelId });
    } else {
      saveBinding({ imageProviderId: provider.id, imageModelId: item.modelId });
    }
  };

  if (status === "loading") {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <div className="max-w-3xl mx-auto px-4 py-8 space-y-8">
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">模型与密钥</h1>
            <p className="text-sm text-gray-600 mt-1">
              三步：添加供应商 → 为增强/反推/生图选模型 → 保存。Key 只存在本机服务端。
            </p>
          </div>
          <Link href="/settings/subscription" className="btn-glass-ghost text-sm">
            套餐授权
          </Link>
        </div>

        <section className="p-5 rounded-2xl bg-white/80 border border-amber-100 space-y-3">
          <h2 className="font-semibold text-gray-800">添加供应商</h2>
          <input
            className="w-full border rounded-xl px-3 py-2 text-sm"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="显示名称"
          />
          <select
            className="w-full border rounded-xl px-3 py-2 text-sm"
            value={form.type}
            onChange={(e) => setForm({ ...form, type: e.target.value })}
          >
            <option value="openai_compat">OpenAI 兼容（DeepSeek / 硅基 / OpenRouter / OpenAI…）</option>
            <option value="volcengine_ark">火山方舟</option>
          </select>
          <input
            className="w-full border rounded-xl px-3 py-2 text-sm"
            value={form.baseUrl}
            onChange={(e) => setForm({ ...form, baseUrl: e.target.value })}
            placeholder="Base URL"
          />
          <input
            type="password"
            className="w-full border rounded-xl px-3 py-2 text-sm"
            value={form.apiKey}
            onChange={(e) => setForm({ ...form, apiKey: e.target.value })}
            placeholder="API Key"
          />
          <button type="button" className="btn-glass" onClick={addProvider}>
            添加
          </button>
          <ul className="text-xs text-gray-500 space-y-1">
            {providers.map((p) => (
              <li key={p.id}>
                {p.name} · {p.type} · {p.baseUrl || "默认"}
              </li>
            ))}
          </ul>
        </section>

        <section className="p-5 rounded-2xl bg-white/80 border border-purple-100 space-y-4">
          <h2 className="font-semibold text-gray-800">能力槽（点击预设快速绑定）</h2>
          {(["chat", "vision", "image"] as const).map((role) => (
            <div key={role}>
              <div className="text-sm font-medium text-gray-700 mb-2">
                {role === "chat" ? "增强 / 对话" : role === "vision" ? "反推" : "生图"}
              </div>
              <div className="flex flex-wrap gap-2">
                {catalog
                  .filter((c) => c.role === role)
                  .map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => applyCatalog(c)}
                      className="text-xs px-3 py-1.5 rounded-full border border-purple-100 hover:bg-purple-50"
                    >
                      {c.label}
                    </button>
                  ))}
              </div>
            </div>
          ))}
          {binding && (
            <pre className="text-[10px] bg-gray-50 p-3 rounded-xl overflow-auto">
              {JSON.stringify(
                {
                  chat: binding.chatModelId,
                  vision: binding.visionModelId,
                  image: binding.imageModelId,
                },
                null,
                2
              )}
            </pre>
          )}
        </section>
      </div>
    </div>
  );
}
