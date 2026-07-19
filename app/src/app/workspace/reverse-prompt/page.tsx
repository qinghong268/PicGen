"use client";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useToast } from "@/components/ui/Toast";
import ImageUpload from "@/components/workspace/ImageUpload";
import ReversePromptResult from "@/components/workspace/ReversePromptResult";
import Link from "next/link";

export default function ReversePromptPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [sourceImageUrl, setSourceImageUrl] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState<any>(null);
  const { showToast } = useToast();

  if (status === "unauthenticated") { router.push("/login"); return null; }
  if (status === "loading") return <div className="min-h-screen flex items-center justify-center"><div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>;

  const handleAnalyze = async () => {
    if (!sourceImageUrl) return;
    setAnalyzing(true);
    try {
      const res = await fetch("/api/generate/reverse-prompt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageUrl: sourceImageUrl }),
      });
      const data = await res.json();
      if (!res.ok) { showToast(data.error || "分析失败", "error"); return; }
      setResult(data.result);
    } catch { showToast("分析失败", "error"); }
    finally { setAnalyzing(false); }
  };

  return (
    <div className="min-h-screen">
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">反向提取提示词</h1>
            <p className="text-gray-600 text-sm mt-1">上传参考图或描述你想要的风格，AI 生成可复用的提示词</p>
          </div>
          <Link href="/workspace" className="btn-glass-ghost text-sm">返回工作台</Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="space-y-4">
            <ImageUpload onUploaded={setSourceImageUrl} />
            {sourceImageUrl && (
              <button onClick={handleAnalyze} disabled={analyzing} className="btn-glass w-full">
                {analyzing ? "分析中..." : "分析风格"}
              </button>
            )}
          </div>
          <div>
            <ReversePromptResult result={result} />
          </div>
        </div>
      </div>
    </div>
  );
}
