"use client";

interface Template {
  id: string;
  name: string;
  description: string;
  category: string;
  size: string;
  isActive: boolean;
  sortOrder: number;
  promptBase: string;
}

interface Props {
  templates: Template[];
  onEdit: (t: Template) => void;
  onToggle: (id: string, active: boolean) => void;
}

const categoryLabels: Record<string, string> = {
  cover: "封面图",
  product: "产品图",
  infographic: "信息图",
};

export default function TemplateList({ templates, onEdit, onToggle }: Props) {
  return (
    <div className="space-y-3">
      {templates.map((tpl) => (
        <div
          key={tpl.id}
          className={`glass-card p-6 flex items-center justify-between ${
            tpl.isActive ? "" : "opacity-60"
          }`}
        >
          <div className="flex-1 mr-4">
            <div className="flex items-center gap-2 mb-1">
              <span className="font-semibold text-sm">{tpl.name}</span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-purple-50 text-gray-400">
                {categoryLabels[tpl.category] || tpl.category}
              </span>
              {!tpl.isActive && (
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-red-500/20 text-red-400">
                  已禁用
                </span>
              )}
            </div>
            <p className="text-xs text-gray-600">{tpl.description}</p>
            <div className="flex items-center gap-3 mt-1.5 text-[10px] text-gray-400">
              <span>Size: {tpl.size}</span>
              <span>Order: {tpl.sortOrder}</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => onEdit(tpl)}
              className="btn-glass-ghost text-xs py-1 px-3"
            >
              编辑
            </button>
            <button
              onClick={() => onToggle(tpl.id, tpl.isActive)}
              className={`text-xs py-1 px-3 rounded-lg ${
                tpl.isActive
                  ? "text-red-400 hover:bg-red-500/20"
                  : "text-green-400 hover:bg-green-500/20"
              }`}
            >
              {tpl.isActive ? "禁用" : "启用"}
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
