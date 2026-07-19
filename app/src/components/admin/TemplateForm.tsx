"use client";
import { useState, useEffect } from "react";

interface Template {
  id?: string;
  name: string;
  description: string;
  category: string;
  size: string;
  promptBase: string;
  sortOrder: number;
}

interface Props {
  template?: Template | null;
  onSave: (data: Template) => void;
  onClose: () => void;
}

const inputClass =
  "w-full bg-purple-50 border border-white/10 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary";

export default function TemplateForm({ template, onSave, onClose }: Props) {
  const [form, setForm] = useState<Template>({
    name: "",
    description: "",
    category: "cover",
    size: "1024x1024",
    promptBase: "",
    sortOrder: 0,
  });

  useEffect(() => {
    if (template) {
      setForm({
        name: template.name,
        description: template.description,
        category: template.category,
        size: template.size,
        promptBase: template.promptBase,
        sortOrder: template.sortOrder,
      });
    }
  }, [template]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(form);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative bg-black/80 backdrop-blur-xl rounded-2xl p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-elevated">
        <h2 className="text-lg font-bold mb-4 text-gray-800">
          {template ? "编辑模板" : "新建模板"}
        </h2>
        <form onSubmit={submit} className="space-y-3">
          <div>
            <label className="text-xs text-gray-600">名称 *</label>
            <input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className={inputClass}
              required
            />
          </div>
          <div>
            <label className="text-xs text-gray-600">描述</label>
            <input
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
              className={inputClass}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-gray-600">分类</label>
              <select
                value={form.category}
                onChange={(e) =>
                  setForm({ ...form, category: e.target.value })
                }
                className={inputClass}
              >
                <option value="cover">封面图</option>
                <option value="product">产品图</option>
                <option value="infographic">信息图</option>
              </select>
            </div>
            <div>
              <label className="text-xs text-gray-600">尺寸</label>
              <select
                value={form.size}
                onChange={(e) => setForm({ ...form, size: e.target.value })}
                className={inputClass}
              >
                <option value="1024x1024">1:1（1024×1024）</option>
                <option value="960x1280">3:4 竖版（960×1280）</option>
                <option value="1280x720">16:9 横版（1280×720）</option>
              </select>
            </div>
          </div>
          <div>
            <label className="text-xs text-gray-600">
              Prompt 模板 * (用 {"{keyword}"} 占位)
            </label>
            <textarea
              value={form.promptBase}
              onChange={(e) =>
                setForm({ ...form, promptBase: e.target.value })
              }
              rows={3}
              className={inputClass}
              required
            />
          </div>
          <div>
            <label className="text-xs text-gray-600">排序</label>
            <input
              type="number"
              value={form.sortOrder}
              onChange={(e) =>
                setForm({ ...form, sortOrder: parseInt(e.target.value) || 0 })
              }
              className={inputClass}
            />
          </div>
          <div className="flex gap-3 pt-2">
            <button type="submit" className="btn-glass flex-1">
              {template ? "保存" : "创建"}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="btn-glass-outline flex-1"
            >
              取消
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
