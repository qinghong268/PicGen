"use client";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import RecordCard from "@/components/history/RecordCard";
import { SkeletonGrid } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/Toast";

type WeeklyStats = {
  weekCount: number;
  topTemplates: { templateId: string; name: string; count: number }[];
};

export default function HistoryPage() {
  const { status } = useSession();
  const router = useRouter();
  const { showToast } = useToast();
  const [records, setRecords] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [filterType, setFilterType] = useState("");
  const [favoriteOnly, setFavoriteOnly] = useState(false);
  const [q, setQ] = useState("");
  const [qInput, setQInput] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [stats, setStats] = useState<WeeklyStats | null>(null);
  const [busy, setBusy] = useState(false);

  const FILTER_TABS = [
    { value: "", label: "全部" },
    { value: "text2img", label: "文生图" },
    { value: "img2img", label: "图生图" },
    { value: "reverse-prompt", label: "反推" },
  ];

  useEffect(() => {
    if (status === "unauthenticated") router.push("/login");
  }, [status, router]);

  const loadRecords = useCallback(() => {
    if (status !== "authenticated") return;
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), limit: "20" });
    if (filterType) params.set("type", filterType);
    if (favoriteOnly) params.set("favorite", "1");
    if (q.trim()) params.set("q", q.trim());
    fetch(`/api/records?${params.toString()}`)
      .then((r) => r.json())
      .then((data) => {
        setRecords(data.records || []);
        setTotal(data.total || 0);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [status, page, filterType, favoriteOnly, q]);

  useEffect(() => {
    loadRecords();
  }, [loadRecords]);

  useEffect(() => {
    if (status !== "authenticated") return;
    fetch("/api/records/stats")
      .then((r) => r.json())
      .then((data) => data.stats && setStats(data.stats))
      .catch(() => {});
  }, [status, records.length]);

  const handleFilterChange = (value: string) => {
    setFilterType(value);
    setPage(1);
    setSelected(new Set());
  };

  const toggleSelect = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setQ(qInput);
    setPage(1);
  };

  const handleBatchDelete = async () => {
    if (selected.size === 0) return;
    if (!confirm(`确定删除选中的 ${selected.size} 条记录？`)) return;
    setBusy(true);
    try {
      const res = await fetch("/api/records/batch-delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: Array.from(selected) }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "批量删除失败", "error");
        return;
      }
      showToast(`已删除 ${data.deleted} 条`, "success");
      setSelected(new Set());
      loadRecords();
    } catch {
      showToast("网络错误", "error");
    } finally {
      setBusy(false);
    }
  };

  const handleClearType = async () => {
    if (!filterType) {
      showToast("请先选择类型再清空", "error");
      return;
    }
    const label = FILTER_TABS.find((t) => t.value === filterType)?.label || filterType;
    if (!confirm(`确定清空「${label}」下的全部记录？此操作不可恢复。`)) return;
    setBusy(true);
    try {
      const res = await fetch("/api/records/batch-delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: filterType }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "清空失败", "error");
        return;
      }
      showToast(`已清空 ${data.deleted} 条`, "success");
      setSelected(new Set());
      loadRecords();
    } catch {
      showToast("网络错误", "error");
    } finally {
      setBusy(false);
    }
  };

  const handleZip = async () => {
    if (selected.size === 0) {
      showToast("请先多选要打包的记录", "error");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/records/zip", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: Array.from(selected) }),
      });
      const ct = res.headers.get("content-type") || "";
      if (ct.includes("application/zip")) {
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "picgen-pack.zip";
        a.click();
        URL.revokeObjectURL(url);
        showToast("打包下载已开始", "success");
        return;
      }
      const data = await res.json();
      if (data.fallback && Array.isArray(data.urls)) {
        showToast("无法直出 zip，已复制图片链接", "info");
        await navigator.clipboard.writeText(data.urls.join("\n"));
        return;
      }
      showToast(data.error || "打包失败", "error");
    } catch {
      showToast("网络错误", "error");
    } finally {
      setBusy(false);
    }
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
      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">生成记录</h1>
            <p className="text-gray-600 mt-1">共 {total} 条记录</p>
          </div>
          <Link href="/workspace" className="btn-glass">新建生成</Link>
        </div>

        {stats && (
          <div className="glass-card px-4 py-3 mb-6 flex flex-wrap items-center gap-4 text-sm">
            <span className="text-gray-700">
              本周出图 <strong className="text-primary">{stats.weekCount}</strong> 张
            </span>
            {stats.topTemplates.length > 0 && (
              <span className="text-gray-500">
                常用：
                {stats.topTemplates.slice(0, 3).map((t) => (
                  <span key={t.templateId} className="ml-2 text-gray-700">
                    {t.name}×{t.count}
                  </span>
                ))}
              </span>
            )}
          </div>
        )}

        <form onSubmit={handleSearch} className="flex gap-2 mb-4">
          <input
            type="search"
            value={qInput}
            onChange={(e) => setQInput(e.target.value)}
            placeholder="搜索提示词 / 备注…"
            className="flex-1 px-3 py-2 rounded-xl border border-gray-200 text-sm bg-white/80"
          />
          <button type="submit" className="btn-glass text-sm">搜索</button>
        </form>

        <div className="flex flex-wrap items-center gap-2 mb-4">
          {FILTER_TABS.map((tab) => (
            <button
              key={tab.value}
              onClick={() => handleFilterChange(tab.value)}
              className={filterType === tab.value ? "tag-active" : "tag"}
            >
              {tab.label}
            </button>
          ))}
          <button
            onClick={() => {
              setFavoriteOnly((v) => !v);
              setPage(1);
            }}
            className={favoriteOnly ? "tag-active" : "tag"}
          >
            ★ 收藏
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 mb-6">
          <button
            type="button"
            disabled={busy || selected.size === 0}
            onClick={handleBatchDelete}
            className="btn-glass-ghost text-sm disabled:opacity-40"
          >
            批量删除{selected.size ? ` (${selected.size})` : ""}
          </button>
          <button
            type="button"
            disabled={busy || selected.size === 0}
            onClick={handleZip}
            className="btn-glass-ghost text-sm disabled:opacity-40"
          >
            打包下载
          </button>
          <button
            type="button"
            disabled={busy || !filterType}
            onClick={handleClearType}
            className="btn-glass-ghost text-sm text-red-500 disabled:opacity-40"
          >
            清空当前类型
          </button>
        </div>

        {loading ? (
          <SkeletonGrid count={8} />
        ) : records.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <svg className="w-28 h-28 text-gray-200 mb-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            <h2 className="text-xl font-semibold text-gray-800 mb-2">还没有作品</h2>
            <p className="text-gray-400 mb-6">去工作台出第一张</p>
            <Link href="/workspace" className="btn-glass">去工作台</Link>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {records.map((r) => (
                <RecordCard
                  key={r.id}
                  record={r}
                  selected={selected.has(r.id)}
                  onToggleSelect={toggleSelect}
                  onUpdated={(updated) =>
                    setRecords((list) => list.map((x) => (x.id === updated.id ? { ...x, ...updated } : x)))
                  }
                  onDeleted={(id) => {
                    setRecords((list) => list.filter((x) => x.id !== id));
                    setSelected((prev) => {
                      const next = new Set(prev);
                      next.delete(id);
                      return next;
                    });
                    setTotal((t) => Math.max(0, t - 1));
                  }}
                />
              ))}
            </div>
            {total > 20 && (
              <div className="flex items-center justify-center gap-4 mt-8">
                <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} className="btn-glass-ghost text-sm">上一页</button>
                <span className="text-sm text-gray-400">第 {page} 页</span>
                <button onClick={() => setPage((p) => p + 1)} disabled={page * 20 >= total} className="btn-glass-ghost text-sm">下一页</button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
