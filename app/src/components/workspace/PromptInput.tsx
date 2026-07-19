"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { useToast } from "@/components/ui/Toast";
import { getSizeLabel } from "@/lib/template-ui";

const SIZES = [
  { value: "960x1280", sublabel: "3:4 · 960×1280" },
  { value: "1024x1024", sublabel: "1:1 · 1024×1024" },
  { value: "1280x544", sublabel: "≈2.35:1 · 1280×544" },
];

interface Props {
  onGenerate: (prompt: string, size: string, count: number) => void;
  generating: boolean;
  selectedTemplate: string | null;
  initialPrompt?: string;
  quotaRemaining?: number;
  maxBatch?: number;
}

export default function PromptInput({ onGenerate, generating, selectedTemplate, initialPrompt, quotaRemaining, maxBatch = 1 }: Props) {
  const [prompt, setPrompt] = useState(initialPrompt || "");
  const [size, setSize] = useState("960x1280");
  const [count, setCount] = useState(1);
  const [enhancedPrompt, setEnhancedPrompt] = useState("");
  const [enhancing, setEnhancing] = useState(false);
  const [enhanceError, setEnhanceError] = useState("");
  const { showToast } = useToast();

  useEffect(() => {
    if (initialPrompt) setPrompt(initialPrompt);
  }, [initialPrompt]);

  // Show enhance errors via toast instead of inline div
  useEffect(() => {
    if (enhanceError) {
      showToast(enhanceError, "error");
      setEnhanceError("");
    }
  }, [enhanceError, showToast]);

  const handleEnhance = async () => {
    if (!prompt.trim()) return;
    setEnhancing(true);
    setEnhanceError("");
    try {
      const style = selectedTemplate ? "" : "general";
      const res = await fetch("/api/enhance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ keyword: prompt.trim(), style }),
      });
      const data = await res.json();
      if (!res.ok) { setEnhanceError(data.error || "增强失败"); return; }
      setEnhancedPrompt(data.enhanced);
    } catch { setEnhanceError("网络错误"); }
    finally { setEnhancing(false); }
  };

  const handleOneClick = async () => {
    if (!prompt.trim()) return;
    // Auto-enhance first
    setEnhancing(true);
    setEnhanceError("");
    let finalPrompt = prompt.trim();
    try {
      const style = selectedTemplate ? "" : "general";
      const res = await fetch("/api/enhance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ keyword: prompt.trim(), style }),
      });
      const data = await res.json();
      if (res.ok && data.enhanced) {
        setEnhancedPrompt(data.enhanced);
        finalPrompt = data.enhanced;
      }
    } catch { showToast("增强失败，使用原始描述生成", "info"); }
    finally { setEnhancing(false); }
    // Then generate
    onGenerate(finalPrompt, size, count);
  };

  const quotaExhausted = quotaRemaining === 0;

  return (
    <form className="glass-card p-6 space-y-5" onSubmit={(e) => e.preventDefault()}>
      {/* Size selector */}
      <div>
        <label className="flex items-center gap-2 text-sm font-medium text-ink-body mb-2">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 5a1 1 0 011-1h4a1 1 0 011 1v5a1 1 0 01-1 1H5a1 1 0 01-1-1V5zm10 0a1 1 0 011-1h4a1 1 0 011 1v3a1 1 0 01-1 1h-4a1 1 0 01-1-1V5zM4 16a1 1 0 011-1h4a1 1 0 011 1v3a1 1 0 01-1 1H5a1 1 0 01-1-1v-3zm10-2a1 1 0 011-1h4a1 1 0 011 1v5a1 1 0 01-1 1h-4a1 1 0 01-1-1v-5z" /></svg>
          尺寸
        </label>
        <div className="flex gap-2">
          {SIZES.map((s) => (
            <button
              key={s.value}
              type="button"
              onClick={() => setSize(s.value)}
              className={`px-4 py-2 rounded-xl text-sm font-medium transition-all duration-200 ${
                size === s.value
                  ? "bg-brand-teal/20 text-ink-primary shadow-glass"
                  : "bg-paper-muted text-ink-muted hover:bg-paper-deep"
              }`}
              title={s.sublabel}
            >
              {getSizeLabel(s.value)}
            </button>
          ))}
        </div>
      </div>

      {/* Batch count */}
      <div>
        <label className="text-sm font-medium text-ink-body mb-2 block">出图数量（当前套餐最多 {maxBatch} 张）</label>
        <div className="flex gap-2 flex-wrap">
          {Array.from({ length: Math.max(maxBatch, 1) }, (_, i) => i + 1).map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setCount(n)}
              className={`px-3 py-1.5 rounded-xl text-sm ${
                count === n ? "bg-brand-teal/20 text-ink-primary" : "bg-paper-muted text-ink-muted"
              }`}
            >
              {n} 张
            </button>
          ))}
        </div>
      </div>

      {/* Step 1: Prompt input */}
      <div>
        <label className="flex items-center gap-2 text-sm font-medium text-ink-body mb-2">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
          输入主题（快速出图，不强制追问）
        </label>
        <div className="flex gap-2">
          <textarea
            value={prompt}
            onChange={(e) => { setPrompt(e.target.value); setEnhancedPrompt(""); setEnhanceError(""); }}
            rows={2}
            className="glass-input resize-none flex-1"
            placeholder="例如：夏日冰饮推荐、AI 工具测评、今日穿搭分享..."
          />
        </div>
        <p className="text-xs text-ink-muted mt-2">输入中文关键词或描述，AI 会增强为高质量英文 prompt</p>
      </div>

      {/* Step 2: Enhanced prompt preview */}
      {enhancedPrompt && (
        <div className="bg-gradient-to-r from-brand-teal/15 to-brand-cyan/5 rounded-xl p-4 border border-brand-teal/20 animate-slide-up">
          <div className="flex items-center gap-2 mb-2">
            <svg className="w-4 h-4 text-brand-teal" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
            <span className="text-xs font-semibold text-brand-teal uppercase tracking-wider">第二步 — AI 增强后的提示词（可编辑）</span>
          </div>
          <textarea
            value={enhancedPrompt}
            onChange={(e) => setEnhancedPrompt(e.target.value)}
            rows={3}
            className="w-full bg-paper-warm border border-paper-line rounded-lg px-3 py-2 text-sm text-ink-primary focus:outline-none focus:ring-2 focus:ring-brand-teal/30 resize-none"
          />
          <p className="text-xs text-ink-muted mt-1.5">可以直接修改上面的提示词，修改后点生成即可</p>
        </div>
      )}

      {/* Main button row: 一键出图 */}
      <div className="space-y-2">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleOneClick}
            disabled={generating || quotaExhausted || (!prompt.trim())}
            className="btn-glass w-full text-base py-3 flex items-center justify-center gap-2"
          >
            {generating ? (
              <>
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                生成中...
              </>
            ) : enhancing ? (
              <>
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                增强中...
              </>
            ) : quotaExhausted ? (
              "今日额度已用完"
            ) : (
              <>
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                一键出图
              </>
            )}
          </button>
          {quotaExhausted && (
            <Link href="/settings/subscription" className="text-sm text-brand-teal hover:underline whitespace-nowrap shrink-0">
              升级额度
            </Link>
          )}
        </div>

        {/* Secondary button row: 先预览增强 */}
        <button
          type="button"
          onClick={handleEnhance}
          disabled={enhancing || !prompt.trim()}
          className="w-full bg-paper-muted text-ink-body hover:bg-paper-deep px-4 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-50"
        >
          {enhancing ? (
            <>
              <span className="w-3.5 h-3.5 border-2 border-white/50 border-t-transparent rounded-full animate-spin inline-block mr-1.5 align-middle" />
              增强中...
            </>
          ) : (
            "先预览增强"
          )}
        </button>
      </div>
    </form>
  );
}
