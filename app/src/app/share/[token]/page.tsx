"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";

export default function SharePage() {
  const params = useParams();
  const token = params.token as string;
  const [record, setRecord] = useState<any>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) return;
    fetch(`/api/share/${token}`)
      .then(async (r) => {
        const data = await r.json();
        if (!r.ok) throw new Error(data.error || "加载失败");
        setRecord(data.record);
      })
      .catch((e) => setError(e.message || "加载失败"))
      .finally(() => setLoading(false));
  }, [token]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (error || !record) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4">
        <p className="text-gray-600">{error || "分享不存在或已关闭"}</p>
        <Link href="/" className="btn-glass text-sm">回首页</Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <div className="max-w-3xl mx-auto px-4 py-10">
        <p className="text-sm text-gray-400 mb-4">只读分享</p>
        {record.imageUrl && (
          <div className="rounded-2xl overflow-hidden bg-purple-50 mb-6">
            <img src={record.imageUrl} alt="" className="w-full object-contain max-h-[70vh]" />
          </div>
        )}
        <h1 className="text-lg font-semibold text-gray-800 mb-2">提示词</h1>
        <p className="text-sm text-gray-600 whitespace-pre-wrap mb-4">
          {record.enhancedPrompt || record.originalPrompt}
        </p>
        {record.note && (
          <p className="text-sm text-gray-400 mb-4">备注：{record.note}</p>
        )}
        <div className="flex items-center gap-3 text-xs text-gray-400">
          {record.template?.name && <span>{record.template.name}</span>}
          <span>{new Date(record.createdAt).toLocaleString("zh-CN")}</span>
        </div>
      </div>
    </div>
  );
}
