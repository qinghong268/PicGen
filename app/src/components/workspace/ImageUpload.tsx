"use client";
import { useState, useRef } from "react";
import { useToast } from "@/components/ui/Toast";

interface Props {
  onUploaded: (url: string) => void;
}

export default function ImageUpload({ onUploaded }: Props) {
  const [preview, setPreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { showToast } = useToast();

  const handleFile = async (file: File) => {
    if (!file.type.startsWith("image/")) {
      showToast("请上传图片文件", "error");
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      if (res.ok) {
        const data = await res.json();
        setPreview(data.url);
        onUploaded(data.url);
      } else {
        // Fallback: use data URL for local preview
        const reader = new FileReader();
        reader.onload = () => {
          const dataUrl = reader.result as string;
          setPreview(dataUrl);
          onUploaded(dataUrl);
        };
        reader.readAsDataURL(file);
      }
    } catch {
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = reader.result as string;
        setPreview(dataUrl);
        onUploaded(dataUrl);
      };
      reader.readAsDataURL(file);
    } finally {
      setUploading(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.stopPropagation();
  };

  return (
    <div
      onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
      onDragLeave={() => setDragOver(false)}
      onDrop={handleDrop}
      onClick={() => fileInputRef.current?.click()}
      className={`glass-card p-6 border-2 border-dashed cursor-pointer transition-all duration-200 text-center ${
        dragOver ? "border-primary bg-brand-purple/20" : preview ? "border-primary/30 bg-purple-50" : "border-white/10 hover:border-primary/40 hover:bg-purple-50"
      }`}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          handleChange(e);
          const file = e.target.files?.[0];
          if (file) handleFile(file);
        }}
      />
      {uploading ? (
        <div className="flex flex-col items-center gap-3 py-6">
          <div className="w-10 h-10 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-gray-600">上传中...</p>
        </div>
      ) : preview ? (
        <div className="space-y-3">
          <img src={preview} alt="已上传的图片" className="max-h-56 mx-auto rounded-xl object-contain shadow-glass" />
          <p className="text-xs text-gray-400">点击更换图片</p>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-3 py-6">
          <div className="w-14 h-14 rounded-2xl bg-brand-purple/20 flex items-center justify-center">
            <svg className="w-7 h-7 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          </div>
          <div>
            <p className="text-sm font-medium text-gray-800">点击或拖拽上传图片</p>
            <p className="text-xs text-gray-400 mt-1">任意尺寸均可，支持 JPG、PNG、WebP（小图自动放大）</p>
          </div>
        </div>
      )}

    </div>
  );
}
