import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { checkQuota } from "@/lib/quota";
import { generateImageToImage } from "@/lib/image-to-image";
import { readUpload, uploadImage } from "@/lib/storage";
import sharp from "sharp";

async function resolveImageBuffer(url: string): Promise<Buffer> {
  // Data URL
  if (url.startsWith("data:")) {
    const commaIndex = url.indexOf(",");
    if (commaIndex < 0) throw new Error("无效的 data URL");
    return Buffer.from(url.slice(commaIndex + 1), "base64");
  }

  // Proxy URL /api/images/xxx — local uploads dir
  if (url.startsWith("/api/images/")) {
    const filename = url.replace("/api/images/", "");
    const buf = await readUpload(filename);
    if (!buf) throw new Error("无法读取上传的图片");
    return buf;
  }

  // External URL
  const res = await fetch(url);
  if (!res.ok) throw new Error("无法下载源图片");
  return Buffer.from(await res.arrayBuffer());
}

async function resizeToMinDimension(buf: Buffer): Promise<Buffer> {
  const meta = await sharp(buf).metadata();
  const width = meta.width || 0;
  const height = meta.height || 0;
  const minDim = Math.min(width, height);

  // Seedream requires ≥ 921600 pixels (~960×960)
  if (minDim >= 960) return buf;

  // Scale up so the smaller dimension = 1024
  const scale = 1024 / minDim;
  const newWidth = Math.round(width * scale);
  const newHeight = Math.round(height * scale);

  return sharp(buf)
    .resize(newWidth, newHeight, { fit: "fill" })
    .png()
    .toBuffer();
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "请先登录" }, { status: 401 });

    const userId = (session.user as any).id;
    const { sourceImageUrl, prompt, size = "1024x1024", templateId } = await req.json();

    if (!sourceImageUrl) return NextResponse.json({ error: "请上传产品图片" }, { status: 400 });
    if (!prompt || !prompt.trim()) return NextResponse.json({ error: "请输入场景描述" }, { status: 400 });

    const quota = await checkQuota(userId);
    if (quota.remaining <= 0) return NextResponse.json({ error: "今日生图额度已用完" }, { status: 429 });

    // Read image + auto-resize if too small
    let imgBuf: Buffer;
    try {
      imgBuf = await resolveImageBuffer(sourceImageUrl);
    } catch (e: any) {
      return NextResponse.json({ error: `读取图片失败: ${e.message}` }, { status: 400 });
    }

    try {
      imgBuf = await resizeToMinDimension(imgBuf);
    } catch {
      // resize failed — try anyway with original
    }

    const record = await prisma.generationRecord.create({
      data: {
        userId,
        templateId: templateId || null,
        originalPrompt: prompt,
        enhancedPrompt: prompt,
        imageSize: size,
        status: "PROCESSING",
        type: "img2img",
        sourceImageUrl,
      },
    });

    let result;
    try {
      result = await generateImageToImage(imgBuf, prompt, size, userId);
    } catch (e: any) {
      await prisma.generationRecord.update({ where: { id: record.id }, data: { status: "FAILED" } });
      return NextResponse.json({ error: `生图失败: ${e.message}`, recordId: record.id }, { status: 500 });
    }

    let storedUrl: string;
    try {
      storedUrl = await uploadImage(result.imageUrl, `${record.id}_img2img_${Date.now()}.png`);
    } catch {
      storedUrl = result.imageUrl;
    }

    await prisma.generationRecord.update({
      where: { id: record.id },
      data: {
        imageUrl: storedUrl,
        status: "COMPLETED",
        seed: result.seed,
        modelName:
          result.modelId || process.env.ARK_IMAGE_MODEL || "doubao-seedream-4-0-250828",
      },
    });

    await prisma.auditLog.create({
      data: {
        userId,
        action: "generate_img2img",
        detail: JSON.stringify({ recordId: record.id, templateId: templateId || null, size }),
        ip: req.headers.get("x-forwarded-for") || undefined,
      },
    }).catch(() => {});

    return NextResponse.json({ recordId: record.id, status: "COMPLETED", imageUrl: storedUrl });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
