"use client";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { useToast } from "@/components/ui/Toast";
import ImageUpload from "@/components/workspace/ImageUpload";
import QuotaBar from "@/components/workspace/QuotaBar";
import Link from "next/link";

const SIZES = [
  { value: "1024x1024", label: "1:1 正方形" },
  { value: "960x1280", label: "3:4 竖版" },
  { value: "1280x720", label: "16:9 横版" },
];

const SCENE_CHIPS = [
  "大理石台面",
  "窗边自然光",
  "白色桌面俯拍",
  "木质背景",
  "户外花园",
];

export default function Img2ImgPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const { showToast } = useToast();
  const [sourceImageUrl, setSourceImageUrl] = useState<string | null>(null);
  const [prompt, setPrompt] = useState("");
  const [size, setSize] = useState("1024x1024");
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    if (status === "unauthenticated") router.push("/login");
  }, [status, router]);

  if (status === "loading") return <div className="min-h-screen flex items-center justify-center"><div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>;
  if (!session) return null;

  const handleAppendScene = (chip: string) => {
    setPrompt((prev) => (prev ? prev + "，" + chip : chip));
  };

  const handleGenerate = async () => {
    if (!sourceImageUrl) {
      showToast("请先上传产品图片", "error");
      return;
    }
    if (!prompt.trim()) {
      showToast("请输入场景描述", "error");
      return;
    }
    setGenerating(true);
    try {
      const res = await fetch("/api/generate/img2img", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sourceImageUrl, prompt: prompt.trim(), size }),
      });
      const data = await res.json();
      if (!res.ok) { showToast(data.error || "生成失败", "error"); return; }
      router.push(`/generate/${data.recordId}`);
    } catch {
      showToast("网络错误，请重试", "error");
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="min-h-screen">
      <QuotaBar />
      <div className="max-w-6xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">产品摆拍</h1>
            <p className="text-gray-600 text-sm mt-1">上传产品图，AI 帮你换背景生成场景图</p>
          </div>
          <Link href="/workspace" className="btn-glass-ghost text-sm">返回工作台</Link>
        </div>

        {/* Main area */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Left: Image upload */}
          <div>
            <h2 className="text-sm font-semibold text-gray-600 uppercase tracking-wider mb-3">上传产品图片</h2>
            <ImageUpload onUploaded={setSourceImageUrl} />
            {sourceImageUrl && <p className="text-xs text-primary mt-2">图片已上传，描述场景后点击生成</p>}
          </div>

          {/* Right: Inline prompt area */}
          <div>
            <h2 className="text-sm font-semibold text-gray-600 uppercase tracking-wider mb-3">描述想要的场景</h2>
            <div className="glass-card p-6 space-y-5">
              {/* Size selector */}
              <div>
                <label className="flex items-center gap-2 text-sm font-medium text-gray-600 mb-2">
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
                        size === s.value ? "bg-primary text-gray-800 shadow-glass" : "bg-purple-50 text-gray-600 hover:bg-surface-hover"
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Scene description textarea */}
              <div>
                <label className="flex items-center gap-2 text-sm font-medium text-gray-600 mb-2">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                  场景描述
                </label>
                <textarea
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  rows={3}
                  className="glass-input resize-none w-full"
                  placeholder="例如：夏日冰饮推荐、AI 工具测评、今日穿搭分享..."
                />
              </div>

              {/* Scene chips */}
              <div>
                <p className="text-xs text-gray-400 mb-2">快捷场景</p>
                <div className="flex flex-wrap gap-2">
                  {SCENE_CHIPS.map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => handleAppendScene(chip)}
                      className="tag"
                    >
                      {chip}
                    </button>
                  ))}
                </div>
              </div>

              {/* Generate button */}
              <button
                type="button"
                onClick={handleGenerate}
                disabled={generating}
                className="btn-glass w-full text-base py-3 flex items-center justify-center gap-2"
              >
                {generating ? (
                  <>
                    <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    生成中...
                  </>
                ) : (
                  <>
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                    生成摆拍图
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
