"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({ name: "", account: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!form.account.trim()) { setError("请输入账号"); return; }
    if (form.password.length < 6) { setError("密码至少 6 位"); return; }
    setLoading(true);
    const res = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: form.account.trim(), password: form.password, name: form.name || form.account.trim() }),
    });
    setLoading(false);
    if (!res.ok) { const data = await res.json(); setError(data.error || "注册失败"); return; }
    router.push("/login");
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] -mt-16 flex items-center justify-center px-4 py-20">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <p className="font-display text-sm text-brand-teal tracking-widest uppercase mb-2">PicGen</p>
          <h1 className="font-display text-3xl font-semibold text-ink-primary mb-2">创建账号</h1>
          <p className="text-ink-body text-sm">注册后即可进入封面工坊</p>
        </div>
        <div className="glass-card p-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-ink-body mb-1.5">昵称（选填）</label>
              <input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="glass-input" placeholder="你的昵称" />
            </div>
            <div>
              <label className="block text-sm font-medium text-ink-body mb-1.5">账号 *</label>
              <input type="text" value={form.account} onChange={(e) => setForm({ ...form, account: e.target.value })} className="glass-input" placeholder="手机号或用户名（如 xiaohongshu666）" required />
              <p className="text-xs text-ink-muted mt-1">可使用任意字母数字组合，不强制邮箱格式</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-ink-body mb-1.5">密码 *（至少 6 位）</label>
              <input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="glass-input" placeholder="至少 6 位" required />
            </div>
            {error && <p className="text-red-600 text-sm">{error}</p>}
            <button type="submit" disabled={loading} className="btn-magazine w-full">{loading ? "注册中..." : "注册"}</button>
          </form>
          <p className="text-center text-sm text-ink-muted mt-6">
            已有账号？<Link href="/login" className="text-brand-teal hover:underline">去登录</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
