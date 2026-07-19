"use client";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { useEffect, useState } from "react";
import ImagePreview from "@/components/generate/ImagePreview";
import PromptInfo from "@/components/generate/PromptInfo";
import { useToast } from "@/components/ui/Toast";

interface RecordData {
  id: string;
  originalPrompt: string;
  enhancedPrompt?: string;
  imageUrl?: string;
  imageSize?: string;
  status: string;
  type?: string;
  sourceImageUrl?: string;
  template?: { name: string; id?: string };
  templateId?: string;
  seed?: number;
  modelName?: string;
  errorMessage?: string;
  createdAt: string;
  batchId?: string | null;
}

const STAGES = [
  {
    key: "enhance",
    label: "增强提示词",
    icon: (
      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 2l1.5 6.5L20 8l-5.5 4 2 6.5L12 15l-4.5 3.5 2-6.5L4 8l6.5-.5L12 2z" />
      </svg>
    ),
  },
  {
    key: "generate",
    label: "AI 生图中",
    icon: (
      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <rect x="3" y="3" width="18" height="18" rx="2" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="8.5" cy="8.5" r="1.5" />
        <path d="M21 15l-5-5L5 21" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    key: "save",
    label: "保存到图库",
    icon: (
      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M7 10l5 5 5-5M12 15V3" />
      </svg>
    ),
  },
];

export default function GeneratePage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { showToast } = useToast();
  const [record, setRecord] = useState<RecordData | null>(null);
  const [siblings, setSiblings] = useState<RecordData[]>([]);
  const [loading, setLoading] = useState(true);
  const [stageIndex, setStageIndex] = useState(0);
  const [saved, setSaved] = useState(false);
  const [retrying, setRetrying] = useState(false);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    const fetchRecord = async () => {
      try {
        const res = await fetch(`/api/generate/${id}`);
        const data = await res.json();
        if (data.record) {
          setRecord(data.record);
          if (Array.isArray(data.siblings) && data.siblings.length > 0) {
            setSiblings(data.siblings);
          }
          if (data.record.status === "COMPLETED" || data.record.status === "FAILED") {
            setLoading(false);
            clearInterval(interval);
          }
        }
      } catch { setLoading(false); }
    };
    fetchRecord();
    interval = setInterval(fetchRecord, 2000);

    // Stage timer
    const timer1 = setTimeout(() => setStageIndex(1), 3000);
    const timer2 = setTimeout(() => setStageIndex(2), 6000);

    return () => {
      clearInterval(interval);
      clearTimeout(timer1);
      clearTimeout(timer2);
    };
  }, [id]);

  const handleRetry = async () => {
    if (!record) return;
    setRetrying(true);
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          templateId: record.templateId || record.template?.id,
          prompt: record.originalPrompt,
          size: record.imageSize,
        }),
      });
      const data = await res.json();
      if (!res.ok || data.error) {
        showToast(data.error || "重试失败", "error");
        return;
      }
      router.push(`/generate/${data.recordId}`);
    } catch {
      showToast("网络错误，请重试", "error");
    } finally {
      setRetrying(false);
    }
  };

  const handleRegenerate = async () => {
    if (!record) return;
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          templateId: record.templateId || record.template?.id,
          prompt: record.originalPrompt,
          size: record.imageSize,
        }),
      });
      const data = await res.json();
      if (!res.ok || data.error) {
        showToast(data.error || "生成失败", "error");
        return;
      }
      router.push(`/generate/${data.recordId}`);
    } catch {
      showToast("网络错误，请重试", "error");
    }
  };

  const handleSwitchStyle = () => {
    if (record) {
      sessionStorage.setItem("picgen_prompt", record.originalPrompt);
    }
    router.push("/workspace");
  };

  const handleCopyPrompt = () => {
    const text = record?.enhancedPrompt || record?.originalPrompt || "";
    navigator.clipboard.writeText(text).then(() => {
      showToast("已复制", "success");
    }).catch(() => {
      showToast("复制失败", "error");
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-6">
        <div className="w-10 h-10 border-3 border-primary border-t-transparent rounded-full animate-spin" />
        <div className="flex flex-col gap-3 w-72">
          {STAGES.map((stage, i) => {
            const isActive = i === stageIndex;
            const isDone = i < stageIndex;
            return (
              <div
                key={stage.key}
                className={`flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all duration-500 ${
                  isActive
                    ? "bg-primary/10 border border-primary/30"
                    : isDone
                    ? "bg-green-50 border border-green-200"
                    : "bg-transparent opacity-40"
                }`}
              >
                <span className={`text-lg ${isActive ? "animate-pulse" : ""}`}>
                  {stage.icon}
                </span>
                <span
                  className={`text-sm ${
                    isActive
                      ? "text-primary font-semibold"
                      : isDone
                      ? "text-green-600"
                      : "text-gray-400"
                  }`}
                >
                  {stage.label}
                </span>
                {isDone && (
                  <svg className="w-4 h-4 text-green-500 ml-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                )}
                {isActive && (
                  <span className="ml-auto w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                )}
              </div>
            );
          })}
        </div>
        <p className="text-gray-400 text-xs">通常需要 5-10 秒</p>
      </div>
    );
  }

  if (!record || record.status === "FAILED") {
    const errorMsg = record?.errorMessage || "未知错误";
    return (
      <div className="min-h-screen">
        <div className="max-w-5xl mx-auto px-4 py-8">
          <button onClick={() => router.push("/workspace")} className="btn-glass-ghost flex items-center gap-1 text-sm mb-8">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
            返回工作台
          </button>

          <div className="flex flex-col items-center justify-center gap-6 py-20">
            <div className="w-16 h-16 rounded-full bg-red-50 flex items-center justify-center">
              <svg className="w-8 h-8 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
            </div>
            <div className="text-center">
              <h2 className="text-lg font-semibold text-gray-800 mb-2">生成失败</h2>
              <p className="text-sm text-gray-600 max-w-md">{errorMsg}</p>
            </div>
            <div className="flex items-center gap-3">
              <button onClick={handleRetry} disabled={retrying} className="btn-glass flex items-center gap-2">
                {retrying ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    重试中...
                  </>
                ) : (
                  "重试同参数"
                )}
              </button>
              <button onClick={() => router.push("/workspace")} className="btn-glass-outline">
                返回修改
              </button>
            </div>
          </div>

          {record && (
            <div className="max-w-md mx-auto">
              <PromptInfo record={record} errorMessage={errorMsg} />
            </div>
          )}
        </div>
      </div>
    );
  }

  const isImg2Img = record.type === "img2img";
  const isReverse = record.type === "reverse-prompt";

  return (
    <div className="min-h-screen">
      <div className="max-w-5xl mx-auto px-4 py-8">
        {/* Top nav */}
        <div className="flex items-center justify-between mb-8">
          <button onClick={() => router.push("/workspace")} className="btn-glass-ghost flex items-center gap-1 text-sm">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
            返回工作台
          </button>
          <div className="flex items-center gap-3">
            {record.imageUrl && (
              <button onClick={() => { window.open(record.imageUrl, "_blank"); }} className="btn-glass-outline text-sm">
                原图打开
              </button>
            )}
            <button onClick={() => { navigator.clipboard.writeText(record.enhancedPrompt || record.originalPrompt); setSaved(true); setTimeout(() => setSaved(false), 2000); }} className="btn-glass text-sm">
              {saved ? "已复制" : "复制提示词"}
            </button>
          </div>
        </div>

        {/* Before/After for img2img */}
        {isImg2Img && record.sourceImageUrl && (
          <div className="mb-8">
            <h2 className="text-sm font-semibold text-gray-600 uppercase tracking-wider mb-3">
              前后对比 — 图生图
            </h2>
            <div className="grid grid-cols-2 gap-4">
              <div className="glass-card p-6">
                <div className="text-xs font-semibold text-gray-400 mb-2 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-amber-400" />
                  原图
                </div>
                <div className="aspect-square rounded-xl overflow-hidden bg-purple-50">
                  <img src={record.sourceImageUrl} alt="原始图片" className="w-full h-full object-contain" />
                </div>
              </div>
              <div className="glass-card p-6">
                <div className="text-xs font-semibold text-gray-400 mb-2 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-green-400" />
                  生成结果
                </div>
                <div className="aspect-square rounded-xl overflow-hidden bg-purple-50">
                  {record.imageUrl ? (
                    <img src={record.imageUrl} alt="生成结果" className="w-full h-full object-contain" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-gray-400 text-xs">生成中...</div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Batch grid */}
        {siblings.length > 1 && (
          <div className="mb-8">
            <h2 className="text-sm font-semibold text-ink-muted uppercase tracking-wider mb-3">
              本批 {siblings.length} 张 · 点击切换
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {siblings.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => router.push(`/generate/${s.id}`)}
                  className={`rounded-xl overflow-hidden border-2 transition-all ${
                    s.id === record.id ? "border-brand-teal shadow-glow" : "border-transparent opacity-80 hover:opacity-100"
                  }`}
                >
                  {s.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={s.imageUrl} alt="" className="w-full aspect-square object-cover" />
                  ) : (
                    <div className="aspect-square bg-paper-muted flex items-center justify-center text-xs text-ink-muted">
                      {s.status}
                    </div>
                  )}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Main image + info */}
        <div className={`grid grid-cols-1 ${isImg2Img || isReverse ? "lg:grid-cols-3" : "lg:grid-cols-3"} gap-8`}>
          <div className="lg:col-span-2">
            {!isImg2Img && <ImagePreview imageUrl={record.imageUrl} />}
          </div>
          <div className="lg:col-span-1">
            <PromptInfo record={record} />
          </div>
        </div>

        {/* Action bar for completed records */}
        {record.status === "COMPLETED" && (
          <div className="mt-10 glass-card p-6">
            <h3 className="text-sm font-semibold text-gray-600 mb-4">继续创作</h3>
            <div className="flex flex-wrap items-center gap-3">
              {/* 下载图片 */}
              {record.imageUrl && (
                <a href={record.imageUrl} download target="_blank" rel="noreferrer">
                  <button className="btn-glass-outline text-sm flex items-center gap-1.5">
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                    下载图片
                  </button>
                </a>
              )}
              {/* 再生成一次 */}
              <button onClick={handleRegenerate} className="btn-glass-outline text-sm flex items-center gap-1.5">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
                再生成一次
              </button>
              {/* 换风格重出 */}
              <button onClick={handleSwitchStyle} className="btn-glass-outline text-sm flex items-center gap-1.5">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01" /></svg>
                换风格重出
              </button>
              {/* 复制提示词 */}
              <button onClick={handleCopyPrompt} className="btn-glass-outline text-sm flex items-center gap-1.5">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3" /></svg>
                复制提示词
              </button>
              {/* 去做摆拍 */}
              <Link href="/workspace/img2img">
                <button className="btn-glass-outline text-sm flex items-center gap-1.5">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                  去做摆拍
                </button>
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
