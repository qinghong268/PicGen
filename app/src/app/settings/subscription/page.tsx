"use client";

import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useToast } from "@/components/ui/Toast";

const DISPLAY_PLANS = [
  {
    name: "Free",
    priceLabel: "¥0 买断",
    dailyQuota: 30,
    maxBatch: 1,
    features: ["须自备 API Key（BYOK，卖方不提供）", "本机账号上限 1", "文生图 + 快速出图", "每日 30 张", "单次 1 张"],
  },
  {
    name: "Pro",
    priceLabel: "¥149 买断",
    dailyQuota: 200,
    maxBatch: 4,
    features: ["仍须自备 API Key（BYOK）", "本机账号上限 5", "图生图 + 反推 + 对话精修", "每日 200 / 单次 4 张", "收藏分享"],
  },
  {
    name: "Enterprise",
    priceLabel: "¥499 买断",
    dailyQuota: 1000,
    maxBatch: 8,
    features: ["仍须自备 API Key（BYOK）", "本机账号上限 20", "批量差异 + 统计", "每日 1000 / 单次 8 张"],
  },
];

type SellLinks = {
  buyUrlPro: string;
  buyUrlEnterprise: string;
  supportNote: string;
};

export default function SubscriptionPage() {
  const { status } = useSession();
  const router = useRouter();
  const { showToast } = useToast();
  const [current, setCurrent] = useState<any>(null);
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [sell, setSell] = useState<SellLinks>({
    buyUrlPro: "",
    buyUrlEnterprise: "",
    supportNote: "",
  });

  const refresh = () => {
    fetch("/api/user/subscription")
      .then((r) => r.json())
      .then((d) => setCurrent(d.subscription?.plan))
      .catch(() => {});
  };

  useEffect(() => {
    if (status === "unauthenticated") router.push("/login");
    if (status === "authenticated") {
      refresh();
      fetch("/api/sell")
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (d) {
            setSell({
              buyUrlPro: d.buyUrlPro || "",
              buyUrlEnterprise: d.buyUrlEnterprise || "",
              supportNote: d.supportNote || "",
            });
          }
        })
        .catch(() => {});
    }
  }, [status, router]);

  const handleActivate = async () => {
    if (!code.trim()) {
      showToast("请粘贴授权码", "error");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/license/activate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: code.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "激活失败", "error");
        return;
      }
      showToast(data.message || "激活成功", "success");
      setCode("");
      setCurrent(data.subscription?.plan);
    } catch {
      showToast("网络错误", "error");
    } finally {
      setLoading(false);
    }
  };

  const handlePasteFromClipboard = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (!text.trim()) {
        showToast("剪贴板为空", "error");
        return;
      }
      setCode(text.trim());
      showToast("已粘贴授权码", "success");
    } catch {
      showToast("无法读取剪贴板，请手动粘贴", "error");
    }
  };

  const openBuy = (plan: "Pro" | "Enterprise") => {
    const url = plan === "Pro" ? sell.buyUrlPro : sell.buyUrlEnterprise;
    if (!url.trim()) {
      showToast(
        "未配置购买链接：请复制 config/sell.example.json 为 config/sell.json，填入发卡网商品 URL",
        "error"
      );
      return;
    }
    window.open(url, "_blank", "noopener,noreferrer");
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
      <div className="max-w-5xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">套餐与授权</h1>
            <p className="text-gray-600 text-sm mt-1">
              买断只解锁功能档位 · 粘贴授权码升级 · API 费用自付（卖方不提供 Key）
            </p>
          </div>
          <div className="flex gap-2">
            <Link href="/settings/models" className="btn-glass-ghost text-sm">
              模型与密钥
            </Link>
            <Link href="/workspace" className="btn-glass-ghost text-sm">
              返回工作台
            </Link>
          </div>
        </div>

        {current && (
          <div className="mb-6 p-4 rounded-2xl bg-amber-50 border border-amber-100 text-sm text-gray-700">
            当前套餐：<strong>{current.name}</strong>
            {current.maxBatch != null && <> · 单次最多 {current.maxBatch} 张</>}
            {current.dailyQuota != null && <> · 日额度 {current.dailyQuota}</>}
            {current.price != null && (
              <> · 标价 ¥{(current.price / 100).toFixed(0)} 买断</>
            )}
          </div>
        )}

        <div className="mb-8 p-5 rounded-2xl border border-purple-100 bg-white/80 space-y-3">
          <label className="block text-sm font-medium text-gray-700">授权码激活</label>
          {sell.supportNote ? (
            <p className="text-xs text-gray-500">{sell.supportNote}</p>
          ) : null}
          <textarea
            value={code}
            onChange={(e) => setCode(e.target.value)}
            rows={3}
            placeholder="粘贴 licenses/demo-pro.txt 中的授权码…"
            className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm font-mono"
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={loading}
              onClick={handleActivate}
              className="btn-glass disabled:opacity-50"
            >
              {loading ? "激活中…" : "激活买断套餐"}
            </button>
            <button
              type="button"
              onClick={handlePasteFromClipboard}
              className="btn-glass-ghost text-sm"
            >
              从剪贴板粘贴
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {DISPLAY_PLANS.map((plan) => {
            const isCurrent = current?.name === plan.name;
            const showBuy = plan.name === "Pro" || plan.name === "Enterprise";
            return (
              <div
                key={plan.name}
                className={`p-5 rounded-2xl border-2 ${
                  isCurrent ? "border-brand-purple/50 bg-brand-purple/10" : "border-transparent bg-white/70"
                }`}
              >
                <div className="font-bold text-lg text-gray-800">{plan.name}</div>
                <div className="text-brand-purple font-semibold mt-1">{plan.priceLabel}</div>
                <ul className="mt-3 space-y-1 text-xs text-gray-600">
                  {plan.features.map((f) => (
                    <li key={f}>· {f}</li>
                  ))}
                </ul>
                {isCurrent && (
                  <div className="mt-3 text-xs text-brand-purple font-medium">当前已激活</div>
                )}
                {showBuy && !isCurrent && (
                  <button
                    type="button"
                    onClick={() => openBuy(plan.name as "Pro" | "Enterprise")}
                    className="mt-4 btn-glass text-sm w-full"
                  >
                    去购买升级
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
