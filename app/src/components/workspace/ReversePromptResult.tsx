"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

interface Props { result: { style: string; composition: string; colors: string; prompt: string } | null }

const colorSwatches = (colors: string) => {
  const matches = colors.match(/#[0-9A-Fa-f]{6}/g);
  if (!matches) return null;
  return (
    <div className="flex gap-1.5 mt-1">
      {matches.map((c) => <div key={c} className="w-5 h-5 rounded-full border border-white/10" style={{ backgroundColor: c }} title={c} />)}
    </div>
  );
};

export default function ReversePromptResult({ result }: Props) {
  const router = useRouter();
  const [copied, setCopied] = useState(false);
  if (!result) return null;

  const handleUsePrompt = () => {
    // Store prompt in sessionStorage and navigate to workspace
    sessionStorage.setItem("picgen_prompt", result.prompt);
    router.push("/workspace");
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(result.prompt);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="glass-card p-6 space-y-4 animate-slide-up">
      <div>
        <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">风格类型</span>
        <p className="text-sm font-medium text-gray-800 mt-1">{result.style}</p>
      </div>
      <div>
        <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">构图特点</span>
        <p className="text-sm text-gray-600 mt-1">{result.composition}</p>
      </div>
      <div>
        <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">配色方案</span>
        <p className="text-xs text-gray-600 mt-1">{result.colors}</p>
        {colorSwatches(result.colors)}
      </div>
      <div>
        <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">可复用提示词</span>
        <p className="text-sm text-gray-600 bg-purple-50 rounded-lg p-3 mt-1 leading-relaxed">{result.prompt}</p>
        <div className="flex gap-2 mt-2">
          <button onClick={handleCopy} className="btn-glass text-xs py-1.5 flex-1">{copied ? "已复制" : "复制提示词"}</button>
          <button onClick={handleUsePrompt} className="btn-glass-outline text-xs py-1.5 flex-1">去工作台使用</button>
        </div>
      </div>
    </div>
  );
}
