"use client";
import { signIn } from "next-auth/react";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();
  const [account, setAccount] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    const result = await signIn("credentials", { email: account, password, redirect: false });
    setLoading(false);
    if (result?.error) {
      setError("账号或密码错误");
      return;
    }
    router.push("/workspace");
    router.refresh();
  };

  const quickLogin = async (acct: string, pwd: string) => {
    setAccount(acct);
    setPassword(pwd);
    setLoading(true);
    const result = await signIn("credentials", { email: acct, password: pwd, redirect: false });
    setLoading(false);
    if (result?.error) {
      setError("演示账号不可用，请先注册");
      return;
    }
    router.push("/workspace");
    router.refresh();
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] -mt-16 flex items-center justify-center px-4 py-20">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-ink-primary text-ink-inverse font-display text-2xl font-bold mb-4 shadow-magazine-glow relative overflow-hidden">
            <span className="absolute inset-0 bg-gradient-to-br from-brand-teal/55 to-transparent" />
            <span className="relative">P</span>
          </div>
          <h1 className="font-display text-3xl font-semibold text-ink-primary mb-2">PicGen</h1>
          <p className="text-ink-body text-sm">登录封面工坊，开始创作</p>
        </div>

        <div className="grid grid-cols-2 gap-3 mb-6">
          <button
            onClick={() => quickLogin("admin", "admin123")}
            className="glass-card p-5 text-left hover:shadow-soft-lift transition-all border-2 border-transparent hover:border-brand-teal/30"
          >
            <div className="text-xs text-ink-muted mb-1">管理员</div>
            <div className="font-semibold text-sm text-ink-primary">admin</div>
            <div className="text-xs text-ink-muted mt-0.5">密码: admin123</div>
          </button>
          <button
            onClick={() => quickLogin("demo", "demo123")}
            className="glass-card p-5 text-left hover:shadow-soft-lift transition-all border-2 border-transparent hover:border-brand-teal/30"
          >
            <div className="text-xs text-ink-muted mb-1">普通用户</div>
            <div className="font-semibold text-sm text-ink-primary">demo</div>
            <div className="text-xs text-ink-muted mt-0.5">密码: demo123</div>
          </button>
        </div>

        <div className="glass-card p-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-ink-body mb-1.5">账号</label>
              <input
                type="text"
                value={account}
                onChange={(e) => setAccount(e.target.value)}
                className="glass-input"
                placeholder="手机号、邮箱或用户名"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-ink-body mb-1.5">密码</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="glass-input"
                placeholder="输入密码"
                required
              />
            </div>
            {error && <p className="text-red-600 text-sm">{error}</p>}
            <button type="submit" disabled={loading} className="btn-magazine w-full">
              {loading ? "登录中..." : "进入工坊"}
            </button>
          </form>
          <p className="text-center text-sm text-ink-muted mt-6">
            还没有账号？
            <Link href="/register" className="text-brand-teal hover:underline ml-1">
              立即注册
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
