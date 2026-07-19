"use client";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import Link from "next/link";

export default function LandingPage() {
  const { status } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (status === "authenticated") {
      router.push("/workspace");
    }
  }, [status, router]);

  if (status === "loading" || status === "authenticated") {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-brand-teal/30 border-t-brand-teal rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen -mt-16">
      {/* Hero — magazine cover + brand first */}
      <section className="relative overflow-hidden min-h-[100vh] flex items-center">
        <div
          className="absolute inset-0 -z-10"
          style={{
            background:
              "linear-gradient(120deg, rgba(26,23,20,0.88) 0%, rgba(26,23,20,0.55) 42%, rgba(13,148,136,0.25) 100%), radial-gradient(ellipse at 80% 20%, rgba(8,145,178,0.35), transparent 50%)",
          }}
        />
        <div className="absolute inset-0 -z-10 opacity-40 mix-blend-overlay bg-[url('data:image/svg+xml,%3Csvg viewBox=%220 0 200 200%22 xmlns=%22http://www.w3.org/2000/svg%22%3E%3Cfilter id=%22n%22%3E%3CfeTurbulence type=%22fractalNoise%22 baseFrequency=%220.8%22 numOctaves=%224%22/%3E%3C/filter%3E%3Crect width=%22100%25%22 height=%22100%25%22 filter=%22url(%23n)%22/%3E%3C/svg%3E')]" />

        <div className="relative max-w-6xl mx-auto px-4 py-20 sm:py-28 w-full">
          <p className="font-display text-5xl sm:text-7xl font-semibold text-ink-inverse tracking-tight mb-4 animate-fade-in">
            PicGen
          </p>
          <h1 className="font-display text-2xl sm:text-3xl text-ink-inverse/90 font-medium max-w-xl mb-3">
            自媒体封面工坊
          </h1>
          <p className="text-ink-inverse/70 text-base sm:text-lg max-w-md mb-10 leading-relaxed">
            选模板、写主题，十秒出图。杂志封面气质，AI 光感加持。
          </p>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <Link href="/register" className="btn-magazine text-base px-8 py-3.5">
              免费开始
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center justify-center px-8 py-3.5 rounded-xl border border-white/25 text-ink-inverse/90 font-medium hover:bg-white/10 transition-colors"
            >
              登录
            </Link>
          </div>
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-4 py-20">
        <div className="mb-10 max-w-lg">
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-ink-primary mb-2">
            一条路径，出好封面
          </h2>
          <p className="text-ink-body text-sm sm:text-base">
            模板墙 → 尺寸场景 → 一键出图，不为仪表盘堆砌功能。
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {[
            {
              title: "模板墙",
              desc: "情绪色大卡片：清新、科技、美食、极简、夏日、知识卡",
            },
            {
              title: "场景尺寸",
              desc: "小红书竖版 · 方图 · 公众号头条，与可生图像素对齐",
            },
            {
              title: "AI 光感",
              desc: "暖纸底 + 青绿光晕，选中与 CTA 带克制微动效",
            },
          ].map((f) => (
            <div key={f.title} className="border-t-2 border-ink-primary pt-4">
              <h3 className="font-display text-lg font-semibold text-ink-primary mb-2">{f.title}</h3>
              <p className="text-sm text-ink-body leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="max-w-4xl mx-auto px-4 pb-24">
        <div className="relative overflow-hidden rounded-3xl bg-ink-primary text-ink-inverse p-10 sm:p-14 shadow-elevated">
          <div className="absolute -right-10 -top-10 w-48 h-48 rounded-full bg-brand-teal/40 blur-3xl animate-pulse-glow" />
          <div className="absolute -left-8 bottom-0 w-40 h-40 rounded-full bg-brand-cyan/30 blur-3xl" />
          <div className="relative z-10">
            <p className="font-display text-sm tracking-widest uppercase text-brand-teal mb-3">PicGen</p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold mb-4">
              打开封面工坊
            </h2>
            <p className="text-ink-inverse/70 mb-8 max-w-md text-sm sm:text-base">
              注册即用基础额度。授权码升级买断档，自备模型 Key。
            </p>
            <Link href="/register" className="btn-magazine bg-ink-inverse text-ink-primary hover:text-ink-primary">
              开始创作
            </Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-paper-line py-8 text-center text-sm text-ink-muted">
        PicGen — 自媒体创作者的 AI 配图伙伴
      </footer>
    </div>
  );
}
