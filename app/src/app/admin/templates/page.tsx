"use client";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import TemplateList from "@/components/admin/TemplateList";
import TemplateForm from "@/components/admin/TemplateForm";
import Link from "next/link";

export default function AdminTemplatesPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [templates, setTemplates] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<any>(null);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login");
      return;
    }
    if (
      status === "authenticated" &&
      (session?.user as any)?.role !== "ADMIN" &&
      (session?.user as any)?.role !== "OWNER"
    ) {
      router.push("/workspace");
      return;
    }
    if (status === "authenticated") fetchTemplates();
  }, [status]);

  const fetchTemplates = () => {
    setLoading(true);
    fetch("/api/admin/templates")
      .then((r) => r.json())
      .then((d) => setTemplates(d.templates || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  const handleSave = async (data: any) => {
    const url = editingTemplate
      ? `/api/admin/templates/${editingTemplate.id}`
      : "/api/admin/templates";
    const method = editingTemplate ? "PATCH" : "POST";
    await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    setShowForm(false);
    setEditingTemplate(null);
    fetchTemplates();
  };

  const handleToggle = async (id: string, active: boolean) => {
    await fetch(`/api/admin/templates/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !active }),
    });
    fetchTemplates();
  };

  if (status === "loading") {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">模板管理</h1>
            <p className="text-gray-600 text-sm mt-1">
              管理 prompt 模板库
            </p>
          </div>
          <div className="flex gap-2">
            <Link href="/workspace" className="btn-glass-ghost text-sm">
              工作台
            </Link>
            <button
              onClick={() => {
                setEditingTemplate(null);
                setShowForm(true);
              }}
              className="btn-glass text-sm"
            >
              新建模板
            </button>
          </div>
        </div>
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        ) : templates.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <svg className="w-28 h-28 text-white/10 mb-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 5a1 1 0 011-1h14a1 1 0 011 1v2a1 1 0 01-1 1H5a1 1 0 01-1-1V5zm0 8a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H5a1 1 0 01-1-1v-6zm12 0a1 1 0 011-1h2a1 1 0 011 1v6a1 1 0 01-1 1h-2a1 1 0 01-1-1v-6z" />
            </svg>
            <h2 className="text-xl font-semibold text-gray-800 mb-2">还没有模板</h2>
            <p className="text-gray-400 mb-6">创建第一个模板开始使用</p>
            <button
              onClick={() => {
                setEditingTemplate(null);
                setShowForm(true);
              }}
              className="btn-glass"
            >
              创建第一个模板
            </button>
          </div>
        ) : (
          <TemplateList
            templates={templates}
            onEdit={(tpl) => {
              setEditingTemplate(tpl);
              setShowForm(true);
            }}
            onToggle={handleToggle}
          />
        )}
        {showForm && (
          <TemplateForm
            template={editingTemplate}
            onSave={handleSave}
            onClose={() => {
              setShowForm(false);
              setEditingTemplate(null);
            }}
          />
        )}
      </div>
    </div>
  );
}
