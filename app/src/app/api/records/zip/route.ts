import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { buildStoreZip } from "@/lib/records";

/** POST { ids: string[] } — zip of images, or JSON { urls } fallback */
export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "请先登录" }, { status: 401 });

    const userId = (session.user as { id: string }).id;
    const body = await req.json().catch(() => ({}));
    const ids = Array.isArray(body.ids)
      ? body.ids.filter((id: unknown) => typeof id === "string").slice(0, 50)
      : [];
    if (ids.length === 0) {
      return NextResponse.json({ error: "请选择记录" }, { status: 400 });
    }

    const records = await prisma.generationRecord.findMany({
      where: { userId, id: { in: ids }, imageUrl: { not: null } },
      select: { id: true, imageUrl: true },
    });

    const urls = records.map((r) => r.imageUrl!).filter(Boolean);
    if (urls.length === 0) {
      return NextResponse.json({ error: "所选记录无图片", urls: [] }, { status: 400 });
    }

    const entries: { name: string; data: Buffer }[] = [];
    for (let i = 0; i < records.length; i++) {
      const r = records[i];
      try {
        const res = await fetch(r.imageUrl!);
        if (!res.ok) continue;
        const ab = await res.arrayBuffer();
        const ext = guessExt(r.imageUrl!, res.headers.get("content-type"));
        entries.push({ name: `${r.id}${ext}`, data: Buffer.from(ab) });
      } catch {
        // skip failed fetches
      }
    }

    if (entries.length === 0) {
      // Fallback: no server-side fetch available / all failed
      return NextResponse.json({
        fallback: true,
        urls,
        message: "无法打包 zip，已返回图片链接列表",
      });
    }

    const zip = buildStoreZip(entries);
    return new NextResponse(new Uint8Array(zip), {
      status: 200,
      headers: {
        "Content-Type": "application/zip",
        "Content-Disposition": 'attachment; filename="picgen-pack.zip"',
      },
    });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "服务器错误" }, { status: 500 });
  }
}

function guessExt(url: string, contentType: string | null): string {
  if (contentType?.includes("png")) return ".png";
  if (contentType?.includes("webp")) return ".webp";
  if (contentType?.includes("jpeg") || contentType?.includes("jpg")) return ".jpg";
  const m = url.match(/\.(png|jpe?g|webp)(\?|$)/i);
  return m ? `.${m[1].toLowerCase().replace("jpeg", "jpg")}` : ".png";
}
