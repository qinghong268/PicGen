"use client";

interface RecordData {
  originalPrompt: string;
  enhancedPrompt?: string;
  imageSize?: string;
  template?: { name: string };
  seed?: number;
  createdAt: string;
  type?: string;
  sourceImageUrl?: string;
  modelName?: string;
}

const TYPE_LABELS: Record<string, { label: string; color: string }> = {
  "text2img": { label: "文生图", color: "bg-blue-50 text-blue-600" },
  "img2img": { label: "图生图", color: "bg-purple-50 text-purple-600" },
  "reverse-prompt": { label: "反推提示词", color: "bg-amber-50 text-amber-600" },
};

export default function PromptInfo({ record, errorMessage }: { record: RecordData; errorMessage?: string }) {
  const typeInfo = TYPE_LABELS[record.type || "text2img"] || TYPE_LABELS.text2img;

  return (
    <div className="glass-card p-6 space-y-5 sticky top-24">
      {/* Error message */}
      {errorMessage && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-3">
          <p className="text-xs font-semibold text-red-600 uppercase tracking-wider mb-1">错误信息</p>
          <p className="text-sm text-red-700">{errorMessage}</p>
        </div>
      )}

      {/* Type badge */}
      <div>
        <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">生图类型</h3>
        <span className={`inline-block px-2.5 py-1 rounded-full text-xs font-medium ${typeInfo.color}`}>{typeInfo.label}</span>
      </div>

      <div>
        <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">模板风格</h3>
        <p className="text-sm text-gray-800 font-medium">{record.template?.name || "自定义"}</p>
      </div>

      <div>
        <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">尺寸</h3>
        <p className="text-sm text-gray-800">{record.imageSize || "1024x1024"}</p>
      </div>

      <div>
        <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">你的输入</h3>
        <p className="text-sm text-gray-600 bg-purple-50 rounded-lg p-3">{record.originalPrompt}</p>
      </div>

      {record.enhancedPrompt && (
        <div>
          <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1 flex items-center gap-1">
            AI 增强提示词
            <span className="text-[10px] bg-accent-50 text-accent px-1.5 py-0.5 rounded-full">AI</span>
          </h3>
          <p className="text-sm text-gray-600 bg-purple-50 rounded-lg p-3 leading-relaxed">{record.enhancedPrompt}</p>
        </div>
      )}

      {record.seed && (
        <div>
          <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">种子值</h3>
          <p className="text-sm text-gray-600 font-mono">{record.seed}</p>
        </div>
      )}

      {record.modelName && (
        <div>
          <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">AI 模型</h3>
          <p className="text-sm text-gray-600 font-mono text-xs">{record.modelName}</p>
        </div>
      )}

      <div>
        <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">生成时间</h3>
        <p className="text-sm text-gray-600">{new Date(record.createdAt).toLocaleString("zh-CN")}</p>
      </div>
    </div>
  );
}
