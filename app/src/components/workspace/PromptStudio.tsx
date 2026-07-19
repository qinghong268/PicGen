"use client";
import { useState } from "react";
import Link from "next/link";
import { useToast } from "@/components/ui/Toast";
import type { PromptMode, PromptMessage } from "@/lib/prompt-session";

type SessionView = {
  id: string;
  mode: PromptMode;
  messages: PromptMessage[];
  currentPrompt: string;
};

interface Props {
  planName: string;
  seedPrompt?: string;
  onUsePrompt: (prompt: string) => void;
}

const MODES: { id: PromptMode; label: string; proOnly?: boolean }[] = [
  { id: "quick", label: "快速" },
  { id: "guided", label: "帮我理清", proOnly: true },
  { id: "chat", label: "对话微调", proOnly: true },
];

export default function PromptStudio({ planName, seedPrompt = "", onUsePrompt }: Props) {
  const { showToast } = useToast();
  const isFree = !planName || planName === "Free";
  const [mode, setMode] = useState<PromptMode>("quick");
  const [session, setSession] = useState<SessionView | null>(null);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const switchMode = async (next: PromptMode) => {
    if (next !== "quick" && isFree) {
      showToast("精修模式需 Pro 及以上，请先激活授权码", "error");
      return;
    }
    setMode(next);
    setSession(null);
    setInput("");

    if (next === "quick") return;

    setLoading(true);
    try {
      const res = await fetch("/api/prompt-session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create",
          mode: next,
          seedPrompt: seedPrompt || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "创建会话失败", "error");
        setMode("quick");
        return;
      }
      setSession(data.session);
    } catch {
      showToast("网络错误", "error");
      setMode("quick");
    } finally {
      setLoading(false);
    }
  };

  const sendMessage = async () => {
    if (!session || !input.trim() || loading) return;
    setLoading(true);
    try {
      const res = await fetch("/api/prompt-session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "message",
          sessionId: session.id,
          content: input.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "发送失败", "error");
        return;
      }
      setSession(data.session);
      setInput("");
    } catch {
      showToast("网络错误", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="glass-card p-5 space-y-4 mb-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h3 className="text-sm font-semibold text-gray-800">提示词工作室</h3>
          <p className="text-xs text-gray-500 mt-0.5">
            快速不追问；Pro 可引导理清或对话微调
          </p>
        </div>
        <div className="flex gap-1.5 flex-wrap">
          {MODES.map((m) => {
            const locked = !!m.proOnly && isFree;
            const active = mode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => switchMode(m.id)}
                disabled={loading}
                className={`px-3 py-1.5 rounded-xl text-sm font-medium transition-all ${
                  active
                    ? "bg-brand-purple/30 text-gray-800"
                    : locked
                      ? "bg-gray-100 text-gray-400"
                      : "bg-purple-50 text-gray-600 hover:bg-purple-100"
                }`}
                title={locked ? "需 Pro 及以上" : undefined}
              >
                {m.label}
                {locked ? " · Pro" : ""}
              </button>
            );
          })}
        </div>
      </div>

      {mode === "quick" && (
        <p className="text-sm text-gray-600">
          当前为快速通道：下方直接输入主题即可出图，不会弹出追问。
          {isFree && (
            <>
              {" "}
              <Link href="/settings/subscription" className="text-primary hover:underline">
                升级 Pro
              </Link>
              解锁「帮我理清 / 对话微调」。
            </>
          )}
        </p>
      )}

      {mode !== "quick" && (
        <div className="space-y-3">
          <div className="max-h-56 overflow-y-auto space-y-2 rounded-xl bg-purple-50/60 p-3 border border-purple-100">
            {(session?.messages || []).length === 0 && !loading && (
              <p className="text-xs text-gray-400">正在准备会话…</p>
            )}
            {(session?.messages || []).map((m, i) => (
              <div
                key={i}
                className={`text-sm rounded-lg px-3 py-2 ${
                  m.role === "user"
                    ? "bg-white text-gray-800 ml-6"
                    : "bg-brand-purple/15 text-gray-700 mr-6"
                }`}
              >
                {m.content}
              </div>
            ))}
          </div>

          {session?.currentPrompt ? (
            <div className="rounded-xl border border-primary/20 bg-gradient-to-r from-brand-purple/15 to-transparent p-3">
              <p className="text-xs font-semibold text-primary mb-1">当前提示词</p>
              <p className="text-sm text-gray-800 whitespace-pre-wrap">{session.currentPrompt}</p>
            </div>
          ) : null}

          <div className="flex gap-2">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  sendMessage();
                }
              }}
              disabled={loading || !session}
              placeholder={
                mode === "guided" ? "输入本题答案…" : "描述想调整的地方…"
              }
              className="glass-input flex-1 text-sm"
            />
            <button
              type="button"
              onClick={sendMessage}
              disabled={loading || !session || !input.trim()}
              className="btn-glass px-4 text-sm disabled:opacity-50"
            >
              {loading ? "…" : "发送"}
            </button>
          </div>

          <button
            type="button"
            disabled={!session?.currentPrompt?.trim()}
            onClick={() => {
              if (session?.currentPrompt?.trim()) {
                onUsePrompt(session.currentPrompt.trim());
                showToast("已填入下方出图区", "info");
              }
            }}
            className="w-full bg-purple-50 text-gray-700 hover:bg-purple-100 px-4 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-50"
          >
            用当前提示词出图
          </button>
        </div>
      )}
    </div>
  );
}
