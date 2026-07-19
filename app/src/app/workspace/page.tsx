"use client";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { useToast } from "@/components/ui/Toast";
import TemplateSelector from "@/components/workspace/TemplateSelector";
import PromptInput from "@/components/workspace/PromptInput";
import PromptStudio from "@/components/workspace/PromptStudio";
import QuotaBar from "@/components/workspace/QuotaBar";

export default function WorkspacePage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [selectedTemplate, setSelectedTemplate] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);
  const [prefillPrompt, setPrefillPrompt] = useState<string>("");
  const [quotaRemaining, setQuotaRemaining] = useState<number | undefined>(undefined);
  const [showReverseBanner, setShowReverseBanner] = useState(false);

  const { showToast } = useToast();

  const [maxBatch, setMaxBatch] = useState(1);
  const [planName, setPlanName] = useState("Free");

  useEffect(() => {
    if (status === "unauthenticated") router.push("/login");
  }, [status, router]);

  useEffect(() => {
    fetch("/api/templates")
      .then((r) => r.json())
      .then((data) => {
        if (data.templates && data.templates.length > 0) {
          setSelectedTemplate(data.templates[0].id);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    fetch("/api/user/quota")
      .then((r) => r.json())
      .then((data) => data.quota && setQuotaRemaining(data.quota.remaining))
      .catch(() => {});
    fetch("/api/user/subscription")
      .then((r) => r.json())
      .then((d) => {
        const mb = d.subscription?.plan?.maxBatch;
        if (typeof mb === "number") setMaxBatch(mb);
        const name = d.subscription?.plan?.name;
        if (typeof name === "string") setPlanName(name);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const stored = sessionStorage.getItem("picgen_prompt");
    if (stored) {
      setPrefillPrompt(stored);
      setShowReverseBanner(true);
    }
    const tpl = sessionStorage.getItem("picgen_templateId");
    if (tpl) setSelectedTemplate(tpl);
  }, []);

  const handleDismissBanner = () => {
    sessionStorage.removeItem("picgen_prompt");
    sessionStorage.removeItem("picgen_templateId");
    setShowReverseBanner(false);
  };

  const handleGenerate = async (prompt: string, size: string, count: number) => {
    setGenerating(true);
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ templateId: selectedTemplate, prompt, size, count }),
      });
      const data = await res.json();
      if (!res.ok) { showToast(data.error || "生成失败", "error"); return; }
      router.push(`/generate/${data.recordId}`);
    } catch (e) {
      showToast("网络错误，请重试", "error");
    } finally {
      setGenerating(false);
    }
  };

  if (status === "loading") return <div className="min-h-screen flex items-center justify-center"><div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>;
  if (!session) return null;

  return (
    <div className="min-h-screen">
      <QuotaBar />
      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="mb-8 max-w-2xl">
          <p className="text-xs font-semibold tracking-[0.2em] uppercase text-brand-teal mb-2">
            PicGen · 封面工坊
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-ink-primary tracking-tight">
            选风格，写主题，出封面
          </h1>
          <p className="text-ink-body mt-2 text-sm sm:text-base leading-relaxed">
            杂志封面感模板墙 · 一键生成自媒体配图
          </p>
        </div>

        {showReverseBanner && (
          <div className="bg-brand-teal/10 border border-brand-teal/25 rounded-xl p-3 mb-6 flex items-center justify-between">
            <span className="text-sm text-brand-teal">已填入提示词，可直接生成</span>
            <button
              onClick={handleDismissBanner}
              className="ml-4 text-brand-teal hover:opacity-70 transition-colors text-lg leading-none"
            >
              ×
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          <div className="lg:col-span-2">
            <h2 className="text-xs font-semibold text-ink-muted uppercase tracking-wider mb-3">
              选择风格
            </h2>
            <TemplateSelector selected={selectedTemplate} onSelect={setSelectedTemplate} />
          </div>

          <div className="lg:col-span-3">
            <h2 className="text-xs font-semibold text-ink-muted uppercase tracking-wider mb-3">
              输入主题
            </h2>
            <PromptStudio
              planName={planName}
              seedPrompt={prefillPrompt}
              onUsePrompt={(p) => {
                setPrefillPrompt(p);
                setShowReverseBanner(false);
              }}
            />
            <PromptInput
              onGenerate={handleGenerate}
              generating={generating}
              selectedTemplate={selectedTemplate}
              initialPrompt={prefillPrompt}
              quotaRemaining={quotaRemaining}
              maxBatch={maxBatch}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
