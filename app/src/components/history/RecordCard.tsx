"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useToast } from "@/components/ui/Toast";

const STATUS_MAP: Record<string, { label: string; className: string }> = {
  COMPLETED: { label: "已完成", className: "bg-green-50 text-green-600" },
  PROCESSING: { label: "生成中", className: "bg-blue-50 text-blue-600" },
  PENDING: { label: "排队中", className: "bg-gray-50 text-gray-500" },
  FAILED: { label: "失败", className: "bg-red-50 text-red-500" },
};

type Props = {
  record: any;
  selected?: boolean;
  onToggleSelect?: (id: string) => void;
  onUpdated?: (record: any) => void;
  onDeleted?: (id: string) => void;
};

export default function RecordCard({
  record,
  selected,
  onToggleSelect,
  onUpdated,
  onDeleted,
}: Props) {
  const router = useRouter();
  const { showToast } = useToast();
  const status = STATUS_MAP[record.status] || STATUS_MAP.PENDING;
  const [editingNote, setEditingNote] = useState(false);
  const [noteDraft, setNoteDraft] = useState(record.note || "");
  const [busy, setBusy] = useState(false);

  const promptText = record.enhancedPrompt || record.originalPrompt || "";

  const handleCopyPrompt = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    navigator.clipboard.writeText(promptText).then(() => {
      showToast("已复制，去工作台粘贴", "success");
    }).catch(() => showToast("复制失败", "error"));
  };

  const handleFillWorkspace = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    sessionStorage.setItem("picgen_prompt", promptText);
    if (record.templateId) sessionStorage.setItem("picgen_templateId", record.templateId);
    showToast("已填回工作台", "success");
    router.push("/workspace");
  };

  const handleSameAgain = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setBusy(true);
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          templateId: record.templateId || undefined,
          prompt: record.originalPrompt,
          size: record.imageSize || undefined,
          count: 1,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "再出失败", "error");
        return;
      }
      router.push(`/generate/${data.recordId}`);
    } catch {
      showToast("网络错误", "error");
    } finally {
      setBusy(false);
    }
  };

  const handleFavorite = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setBusy(true);
    try {
      const res = await fetch(`/api/records/${record.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isFavorite: !record.isFavorite }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "操作失败", "error");
        return;
      }
      onUpdated?.(data.record);
      showToast(data.record.isFavorite ? "已收藏" : "已取消收藏", "success");
    } catch {
      showToast("网络错误", "error");
    } finally {
      setBusy(false);
    }
  };

  const handleSaveNote = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setBusy(true);
    try {
      const res = await fetch(`/api/records/${record.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ note: noteDraft }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "保存失败", "error");
        return;
      }
      onUpdated?.(data.record);
      setEditingNote(false);
      showToast("备注已保存", "success");
    } catch {
      showToast("网络错误", "error");
    } finally {
      setBusy(false);
    }
  };

  const handleShare = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setBusy(true);
    try {
      const res = await fetch(`/api/records/${record.id}/share`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enable: true }),
      });
      const data = await res.json();
      if (!res.ok || !data.shareUrl) {
        showToast(data.error || "分享失败", "error");
        return;
      }
      await navigator.clipboard.writeText(data.shareUrl);
      onUpdated?.({ ...record, shareToken: data.shareToken });
      showToast("分享链接已复制", "success");
    } catch {
      showToast("网络错误", "error");
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!confirm("确定删除这条记录？")) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/records/${record.id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json();
        showToast(data.error || "删除失败", "error");
        return;
      }
      onDeleted?.(record.id);
      showToast("已删除", "success");
    } catch {
      showToast("网络错误", "error");
    } finally {
      setBusy(false);
    }
  };

  const handleViewDetail = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    router.push(`/generate/${record.id}`);
  };

  return (
    <div className="glass-card p-4 hover:shadow-elevated transition-all duration-200 group relative overflow-hidden">
      {onToggleSelect && (
        <label
          className="absolute top-3 left-3 z-10"
          onClick={(e) => e.stopPropagation()}
        >
          <input
            type="checkbox"
            checked={!!selected}
            onChange={() => onToggleSelect(record.id)}
            className="w-4 h-4 rounded border-gray-300"
          />
        </label>
      )}
      <button
        type="button"
        disabled={busy}
        onClick={handleFavorite}
        className={`absolute top-3 right-3 z-10 text-lg ${record.isFavorite ? "text-amber-500" : "text-gray-300 hover:text-amber-400"}`}
        title={record.isFavorite ? "取消收藏" : "收藏"}
      >
        ★
      </button>

      {record.imageUrl ? (
        <div className="aspect-square rounded-xl overflow-hidden bg-purple-50 mb-3 relative">
          <img
            src={record.imageUrl}
            alt={record.originalPrompt}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
          <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex flex-col items-center justify-center gap-1.5 p-2">
            <button onClick={handleViewDetail} className="px-3 py-1.5 bg-white rounded-xl text-xs font-medium text-gray-800">
              查看详情
            </button>
            <button onClick={handleFillWorkspace} className="px-3 py-1.5 bg-primary rounded-xl text-xs font-medium text-gray-800">
              填回工作台
            </button>
            <button onClick={handleSameAgain} disabled={busy} className="px-3 py-1.5 bg-white/90 rounded-xl text-xs font-medium text-gray-800">
              同款再出
            </button>
          </div>
        </div>
      ) : (
        <div className="aspect-square rounded-xl bg-purple-50 flex items-center justify-center mb-3">
          <span className={`px-2 py-1 rounded-full text-xs ${status.className}`}>{status.label}</span>
        </div>
      )}

      <div>
        <p className="text-xs text-gray-800 font-medium line-clamp-1">{record.originalPrompt}</p>
        <div className="flex items-center justify-between mt-1.5">
          <span className="text-[10px] text-gray-400">{new Date(record.createdAt).toLocaleDateString("zh-CN")}</span>
          <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${status.className}`}>{status.label}</span>
        </div>
        {record.template?.name && (
          <span className="text-[10px] text-gray-400 mt-1 block">{record.template.name}</span>
        )}

        {editingNote ? (
          <div className="mt-2" onClick={(e) => e.stopPropagation()}>
            <textarea
              value={noteDraft}
              onChange={(e) => setNoteDraft(e.target.value)}
              rows={2}
              className="w-full text-xs border rounded-lg p-1.5"
              placeholder="添加备注…"
            />
            <div className="flex gap-1 mt-1">
              <button type="button" onClick={handleSaveNote} className="text-[10px] px-2 py-0.5 bg-primary rounded">保存</button>
              <button type="button" onClick={() => setEditingNote(false)} className="text-[10px] px-2 py-0.5 text-gray-500">取消</button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setNoteDraft(record.note || "");
              setEditingNote(true);
            }}
            className="mt-1 text-[10px] text-gray-400 hover:text-gray-600 line-clamp-1 text-left w-full"
          >
            {record.note || "添加备注…"}
          </button>
        )}

        <div className="flex flex-wrap gap-1 mt-2" onClick={(e) => e.stopPropagation()}>
          <button type="button" onClick={handleCopyPrompt} className="text-[10px] px-1.5 py-0.5 rounded bg-gray-50 text-gray-600">复制</button>
          <button type="button" onClick={handleShare} disabled={busy} className="text-[10px] px-1.5 py-0.5 rounded bg-gray-50 text-gray-600">分享</button>
          <button type="button" onClick={handleDelete} disabled={busy} className="text-[10px] px-1.5 py-0.5 rounded bg-red-50 text-red-500">删除</button>
        </div>
      </div>
    </div>
  );
}
