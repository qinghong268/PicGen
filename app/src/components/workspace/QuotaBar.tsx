"use client";
import { useEffect, useState } from "react";
import Link from "next/link";

export default function QuotaBar() {
  const [quota, setQuota] = useState<{ dailyQuota: number; used: number; remaining: number } | null>(null);

  useEffect(() => {
    fetch("/api/user/quota")
      .then((r) => r.json())
      .then((data) => data.quota && setQuota(data.quota))
      .catch(() => {});
  }, []);

  if (!quota) return null;

  const pct = Math.round((quota.remaining / quota.dailyQuota) * 100);
  const isZero = quota.remaining === 0;

  return (
    <div className="bg-paper-muted/80 border-b border-paper-line">
      <div className="max-w-6xl mx-auto px-4 py-2 flex items-center gap-3 text-sm">
        <span className="text-ink-muted">今日额度</span>
        <div className="flex-1 bg-paper-deep rounded-full h-2 max-w-xs">
          <div
            className={`h-2 rounded-full transition-all duration-500 ${
              isZero ? "bg-red-500" : pct > 20 ? "bg-brand-teal" : "bg-brand-amber"
            }`}
            style={{ width: `${pct}%` }}
          />
        </div>
        <span
          className={`font-medium ${
            isZero ? "text-red-600" : pct > 20 ? "text-ink-body" : "text-brand-amber"
          }`}
        >
          {quota.remaining} / {quota.dailyQuota}
        </span>
        {isZero && (
          <Link
            href="/settings/subscription"
            className="text-red-600 text-xs font-medium hover:underline whitespace-nowrap"
          >
            升级套餐
          </Link>
        )}
      </div>
    </div>
  );
}
