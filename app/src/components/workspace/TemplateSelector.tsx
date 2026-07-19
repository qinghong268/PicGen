"use client";
import { useState, useEffect } from "react";
import { getMoodPalette, getSceneTag, getSizeLabel } from "@/lib/template-ui";

interface Template {
  id: string;
  name: string;
  description: string;
  category: string;
  size: string;
  promptBase: string;
  sortOrder: number;
}

const FALLBACK_TEMPLATES: Template[] = [
  {
    id: "1",
    name: "小红书清新生活",
    description: "自然光、浅色留白，适合生活方式/美妆/穿搭封面（3:4）",
    category: "cover",
    size: "960x1280",
    promptBase: "Fresh aesthetic... {keyword}",
    sortOrder: 1,
  },
  {
    id: "2",
    name: "公众号科技专业",
    description: "蓝白科技感横图，适合科技/商业头条（约 2.35:1）",
    category: "cover",
    size: "1280x544",
    promptBase: "Clean tech... {keyword}",
    sortOrder: 2,
  },
  {
    id: "3",
    name: "美食暖色探店",
    description: "暖色美食摄影，适合探店/食谱笔记",
    category: "cover",
    size: "960x1280",
    promptBase: "Warm food... {keyword}",
    sortOrder: 3,
  },
  {
    id: "4",
    name: "极简品牌杂志",
    description: "高级留白杂志感，适合品牌/设计/读书",
    category: "cover",
    size: "1024x1024",
    promptBase: "Minimalist... {keyword}",
    sortOrder: 4,
  },
  {
    id: "5",
    name: "夏日活力旅行",
    description: "高饱和户外活力，适合旅行/运动",
    category: "cover",
    size: "960x1280",
    promptBase: "Vibrant summer... {keyword}",
    sortOrder: 5,
  },
  {
    id: "6",
    name: "知识效率卡片",
    description: "职场/知识类信息卡片风，适合干货笔记",
    category: "cover",
    size: "960x1280",
    promptBase: "Knowledge card... {keyword}",
    sortOrder: 6,
  },
];

function aspectHint(size: string): string {
  if (size === "960x1280") return "3:4";
  if (size === "1024x1024") return "1:1";
  if (size === "1280x544") return "≈2.35:1";
  return size;
}

export default function TemplateSelector({
  selected,
  onSelect,
}: {
  selected: string | null;
  onSelect: (id: string) => void;
}) {
  const [templates, setTemplates] = useState<Template[]>(FALLBACK_TEMPLATES);

  useEffect(() => {
    fetch("/api/templates")
      .then((r) => r.json())
      .then((data) => data.templates && setTemplates(data.templates))
      .catch(() => {});
  }, []);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
      {templates.map((tpl) => {
        const mood = getMoodPalette(tpl.name);
        const isSelected = selected === tpl.id;
        return (
          <button
            key={tpl.id}
            type="button"
            onClick={() => onSelect(tpl.id)}
            className={`group relative w-full text-left overflow-hidden rounded-2xl border transition-all duration-300 ${
              isSelected
                ? "border-transparent shadow-magazine-glow scale-[1.01]"
                : "border-paper-line/80 hover:border-paper-line hover:shadow-soft-lift"
            }`}
            style={{
              background: isSelected
                ? `linear-gradient(145deg, ${mood.soft} 0%, #FFFEFB 55%, ${mood.soft} 100%)`
                : "linear-gradient(160deg, #FFFEFB 0%, #F8F4EC 100%)",
              boxShadow: isSelected
                ? `0 0 0 2px ${mood.accent}55, 0 12px 36px ${mood.accent}28`
                : undefined,
            }}
          >
            {/* Mood color bar — magazine spine */}
            <div
              className="absolute left-0 top-0 bottom-0 w-1.5"
              style={{ background: mood.accent }}
              aria-hidden
            />
            {/* Soft AI glow blob */}
            <div
              className={`pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full blur-2xl transition-opacity duration-500 ${
                isSelected ? "opacity-70" : "opacity-30 group-hover:opacity-50"
              }`}
              style={{ background: mood.accent }}
              aria-hidden
            />

            <div className="relative pl-5 pr-4 py-4">
              <div className="flex items-start justify-between gap-2 mb-2">
                <h3
                  className="font-display text-base font-semibold tracking-tight"
                  style={{ color: mood.ink }}
                >
                  {tpl.name}
                </h3>
                {isSelected && (
                  <span
                    className="shrink-0 text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-md text-white animate-scale-in"
                    style={{ background: mood.accent }}
                  >
                    已选
                  </span>
                )}
              </div>

              <p className="text-xs text-ink-body leading-relaxed mb-3 line-clamp-2">
                {tpl.description}
              </p>

              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-medium border"
                  style={{
                    color: mood.ink,
                    background: mood.soft,
                    borderColor: `${mood.accent}33`,
                  }}
                >
                  {getSceneTag(tpl.size)}
                </span>
                <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-medium bg-paper-muted text-ink-muted border border-paper-line">
                  {getSizeLabel(tpl.size)}
                </span>
                <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] text-ink-muted">
                  {aspectHint(tpl.size)} · 默认
                </span>
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}
