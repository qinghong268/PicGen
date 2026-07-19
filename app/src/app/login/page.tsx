"use client";
import { signIn, useSession } from "next-auth/react";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const switchMode = searchParams.get("switch") === "1";
  const { status } = useSession();
  const [account, setAccount] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [booting, setBooting] = useState(!switchMode);

  useEffect(() => {
    if (status === "authenticated" && !switchMode) {
      router.replace("/workspace");
      return;
    }
    if (switchMode || status !== "unauthenticated") {
      setBooting(false);
      return;
    }

    let cancelled = false;
    (async () => {
      setBooting(true);
      const result = await signIn("credentials", {
        autoLocal: "1",
        redirect: false,
      });
      if (cancelled) return;
      if (result?.error) {
        setBooting(false);
        setError("无法自动登录本机账号，请手动登录");
        return;
      }
      router.replace("/workspace");
      router.refresh();
    })();

    return () => {
      cancelled = true;
    };
  }, [status, router, switchMode]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    const result = await signIn("credentials", {
      email: account.trim(),
      password,
      redirect: false,
    });
    setLoading(false);
    if (result?.error) {
      setError("账号或密码错误");
      return;
    }
    router.push("/workspace");
    router.refresh();
  };

  if (status === "loading" || booting) {
    return (
      <div className="min-h-[calc(100vh-4rem)] flex flex-col items-center justify-center gap-3">
        <div className="w-8 h-8 border-2 border-brand-teal border-t-transparent rounded-full animate-spin" />
        <p className="text-sm text-ink-muted">正在进入本机账号…</p>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-4rem)] -mt-16 flex items-center justify-center px-4 py-20">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="font-display text-3xl font-semibold text-ink-primary mb-2">
            {switchMode ? "切换账号" : "登录"}
          </h1>
          <p className="text-ink-body text-sm">本机可创建多个账号（人数上限随套餐）</p>
        </div>

        <form onSubmit={handleSubmit} className="glass-card p-6 space-y-4">
          {error && <p className="text-sm text-red-500">{error}</p>}
          <div>
            <label className="text-sm text-ink-muted">账号</label>
            <input
              value={account}
              onChange={(e) => setAccount(e.target.value)}
              className="mt-1 w-full rounded-xl border border-paper-line px-3 py-2 text-sm"
              autoComplete="username"
            />
          </div>
          <div>
            <label className="text-sm text-ink-muted">密码</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 w-full rounded-xl border border-paper-line px-3 py-2 text-sm"
              autoComplete="current-password"
            />
          </div>
          <button type="submit" disabled={loading} className="btn-glass w-full disabled:opacity-50">
            {loading ? "登录中…" : "登录"}
          </button>
          <button
            type="button"
            className="btn-glass-ghost w-full text-sm"
            onClick={async () => {
              setLoading(true);
              await signIn("credentials", { autoLocal: "1", redirect: false });
              setLoading(false);
              router.push("/workspace");
              router.refresh();
            }}
          >
            回到本机主账号
          </button>
        </form>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center">
          <div className="w-8 h-8 border-2 border-brand-teal border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
