import type { Metadata } from "next";
import "./globals.css";
import Navbar from "@/components/ui/Navbar";
import { ToastProvider } from "@/components/ui/Toast";
import { Providers } from "./providers";
import BackgroundGlow from "@/components/ui/BackgroundGlow";
import MobileTabBar from "@/components/ui/MobileTabBar";

export const metadata: Metadata = {
  title: { default: "PicGen | AI 生图平台", template: "%s | PicGen" },
  description: "自媒体创作者的 AI 配图工具。选模板、输关键词，10 秒出图。",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <body>
        <Providers>
          <ToastProvider>
            <BackgroundGlow />
            <Navbar />
            <main className="min-h-screen pt-16 pb-20 sm:pb-0">{children}</main>
            <MobileTabBar />
          </ToastProvider>
        </Providers>
      </body>
    </html>
  );
}
