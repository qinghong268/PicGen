"use client";
import { useState } from "react";

export default function ImagePreview({ imageUrl }: { imageUrl?: string }) {
  const [loaded, setLoaded] = useState(false);

  if (!imageUrl) return <div className="aspect-square bg-purple-50 rounded-2xl flex items-center justify-center text-gray-400">暂无图片</div>;

  return (
    <div className="relative aspect-square rounded-2xl overflow-hidden bg-purple-50">
      {!loaded && <div className="absolute inset-0 shimmer-bg" />}
      <img src={imageUrl} alt="Generated" onLoad={() => setLoaded(true)} className={`w-full h-full object-cover transition-opacity duration-500 ${loaded ? "opacity-100" : "opacity-0"}`} />
    </div>
  );
}
