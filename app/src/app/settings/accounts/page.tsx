"use client";

import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useToast } from "@/components/ui/Toast";

type UserRow = {
  id: string;
  email: string;
  name: string | null;
  role: string;
  createdAt: string;
  subscription?: { plan?: { name: string } } | null;
};

type Limit = {
  userCount: number;
  maxUsers: number;
  planName: string;
  canCreate: boolean;
};

export default function AccountsPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const { showToast } = useToast();
  const [users, setUsers] = useState<UserRow[]>([]);
  const [limit, setLimit] = useState<Limit | null>(null);
  const [currentUserId, setCurrentUserId] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(() => {
    fetch("/api/settings/accounts")
      .then((r) => r.json())
      .then((d) => {
        if (d.error) {
          showToast(d.error, "error");
          return;
        }
        setUsers(d.users || []);
        setLimit(d.limit || null);
        setCurrentUserId(d.currentUserId || "");
      })
      .catch(() => showToast("加载失败", "error"));
  }, [showToast]);

  useEffect(() => {
    if (status === "unauthenticated") router.push("/login");
    if (status === "authenticated") refresh();
  }, [status, router, refresh]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/settings/accounts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, name }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "创建失败", "error");
        return;
      }
      showToast("账号已创建", "success");
      setEmail("");
      setPassword("");
      setName("");
      refresh();
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("确定删除该账号及其生成记录？")) return;
    const res = await fetch("/api/settings/accounts", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "删除失败", "error");
      return;
    }
    showToast("已删除", "success");
    refresh();
  };

  if (status === "loading") {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const isOwner =
    (session?.user as { role?: string })?.role === "OWNER" ||
    (session?.user as { role?: string })?.role === "ADMIN";

  return (
    <div className="min-h-screen">
      <div className="max-w-3xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">账号管理</h1>
            <p className="text-sm text-gray-600 mt-1">
              本机永久保存 · 上限随套餐变化
              {limit && (
                <>
                  （当前 {limit.userCount}/{limit.maxUsers}，档位 {limit.planName}）
                </>
              )}
            </p>
          </div>
          <Link href="/workspace" className="btn-glass-ghost text-sm">
            返回工作台
          </Link>
        </div>

        <div className="space-y-3 mb-8">
          {users.map((u) => (
            <div
              key={u.id}
              className="flex items-center justify-between p-4 rounded-2xl border border-gray-100 bg-white/80"
            >
              <div>
                <div className="font-medium text-gray-800">
                  {u.name || u.email}
                  {u.role === "OWNER" && (
                    <span className="ml-2 text-xs text-brand-teal">本机主账号</span>
                  )}
                  {u.id === currentUserId && (
                    <span className="ml-2 text-xs text-amber-600">当前登录</span>
                  )}
                </div>
                <div className="text-xs text-gray-500">
                  {u.email}
                  {u.subscription?.plan?.name ? ` · ${u.subscription.plan.name}` : ""}
                </div>
              </div>
              {isOwner && u.role !== "OWNER" && u.id !== currentUserId && (
                <button
                  type="button"
                  onClick={() => handleDelete(u.id)}
                  className="text-sm text-red-500 hover:underline"
                >
                  删除
                </button>
              )}
            </div>
          ))}
        </div>

        <form onSubmit={handleCreate} className="p-5 rounded-2xl border border-purple-100 bg-white/80 space-y-3">
          <h2 className="font-semibold text-gray-800">新建账号</h2>
          {!limit?.canCreate && (
            <p className="text-xs text-amber-700">
              已达人数上限。激活更高档授权码可提高上限（Pro 5 / Enterprise 20），或删除不用的账号。
            </p>
          )}
          <input
            placeholder="账号"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-xl border px-3 py-2 text-sm"
            required
          />
          <input
            placeholder="显示名（可选）"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-xl border px-3 py-2 text-sm"
          />
          <input
            type="password"
            placeholder="密码（至少 6 位）"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-xl border px-3 py-2 text-sm"
            required
            minLength={6}
          />
          <button
            type="submit"
            disabled={loading || !limit?.canCreate}
            className="btn-glass disabled:opacity-50"
          >
            {loading ? "创建中…" : "创建并永久保存"}
          </button>
        </form>

        <p className="text-xs text-gray-500 mt-4">
          切换账号：右上角退出登录 → 在登录页输入账号密码；或点「回到本机主账号」。
        </p>
      </div>
    </div>
  );
}
