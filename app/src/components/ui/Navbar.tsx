"use client";
import { useSession, signOut } from "next-auth/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

const navLinks = [
  { href: "/workspace", label: "工作台" },
  { href: "/workspace/img2img", label: "产品摆拍" },
  { href: "/workspace/reverse-prompt", label: "反推提示词" },
  { href: "/history", label: "记录" },
];

export default function Navbar() {
  const { data: session } = useSession();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  if (!session || pathname === "/login" || pathname === "/register") return null;

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-paper-warm/70 backdrop-blur-2xl border-b border-paper-line/80 h-16">
      <div className="max-w-6xl mx-auto px-4 h-full flex items-center justify-between">
        <Link href="/workspace" className="flex items-center gap-2.5 group">
          <span className="relative w-9 h-9 rounded-xl bg-ink-primary flex items-center justify-center text-ink-inverse text-sm font-display font-bold shadow-soft-lift overflow-hidden">
            <span className="absolute inset-0 bg-gradient-to-br from-brand-teal/50 to-transparent opacity-80" />
            <span className="relative">P</span>
          </span>
          <span className="font-display text-xl font-semibold tracking-tight text-ink-primary group-hover:text-brand-teal transition-colors">
            PicGen
          </span>
        </Link>

        <div className="hidden sm:flex items-center gap-1">
          {navLinks.map((link) => {
            const active =
              link.href === "/workspace"
                ? pathname === "/workspace"
                : pathname.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`px-3 py-2 rounded-xl text-sm font-medium transition-colors ${
                  active
                    ? "bg-brand-teal/12 text-brand-teal"
                    : "text-ink-muted hover:text-ink-primary hover:bg-paper-muted"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </div>

        <div className="relative">
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-paper-muted transition-colors"
          >
            <div className="w-7 h-7 rounded-full bg-brand-teal/15 flex items-center justify-center text-brand-teal text-xs font-bold">
              {session?.user?.name?.[0] || session?.user?.email?.[0] || "U"}
            </div>
            <span className="text-sm text-ink-muted hidden sm:block">
              {session?.user?.name || session?.user?.email}
            </span>
          </button>

          {menuOpen && (
            <>
              <div className="fixed inset-0" onClick={() => setMenuOpen(false)} />
              <div className="absolute right-0 top-full mt-2 w-48 bg-paper-warm/95 backdrop-blur-xl rounded-2xl shadow-elevated border border-paper-line py-1 animate-scale-in">
                <div className="px-4 py-2 border-b border-paper-line">
                  <p className="text-sm font-medium text-ink-primary">
                    {session?.user?.name || "用户"}
                  </p>
                  <p className="text-xs text-ink-muted">{session?.user?.email}</p>
                </div>
                <Link
                  href="/settings/accounts"
                  onClick={() => setMenuOpen(false)}
                  className="block px-4 py-2 text-sm text-ink-body hover:bg-paper-muted transition-colors"
                >
                  账号管理
                </Link>
                <Link
                  href="/settings/subscription"
                  onClick={() => setMenuOpen(false)}
                  className="block px-4 py-2 text-sm text-ink-body hover:bg-paper-muted transition-colors"
                >
                  套餐方案
                </Link>
                {((session?.user as { role?: string })?.role === "OWNER" ||
                  (session?.user as { role?: string })?.role === "ADMIN") && (
                  <Link
                    href="/admin/templates"
                    onClick={() => setMenuOpen(false)}
                    className="block px-4 py-2 text-sm text-ink-body hover:bg-paper-muted transition-colors"
                  >
                    模板管理
                  </Link>
                )}
                <button
                  onClick={() => signOut({ callbackUrl: "/login?switch=1" })}
                  className="w-full text-left px-4 py-2 text-sm text-ink-body hover:bg-paper-muted transition-colors"
                >
                  退出 / 切换账号
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
