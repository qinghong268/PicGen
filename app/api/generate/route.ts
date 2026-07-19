import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { enhancePrompt } from "@/lib/llm-enhancer";
import { generateImage } from "@/lib/image-generator";
import { uploadImage } from "@/lib/storage";
import { checkQuota, consumeQuota } from "@/lib/quota";

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "请先登录" }, { status: 401 });

    const userId = (session.user as any).id;
    const { templateId, prompt, size = "1024x1024" } = await req.json();

    if (!prompt || !prompt.trim()) return NextResponse.json({ error: "请输入关键词或提示词" }, { status: 400 });

    // Check quota
    const quota = await checkQuota(userId);
    if (quota.remaining <= 0) return NextResponse.json({ error: "今日生图额度已用完，请明天再来" }, { status: 429 });

    // Get template style
    let style = "general";
    let promptBase = prompt;
    if (templateId) {
      const template = await prisma.promptTemplate.findUnique({ where: { id: templateId } });
      if (template) {
        style = template.name;
        promptBase = template.promptBase.replace("{keyword}", prompt);
      }
    }

    // Create record with PENDING status
    const record = await prisma.generationRecord.create({
      data: {
        userId,
        templateId: templateId || null,
        originalPrompt: prompt,
        enhancedPrompt: null,
        imageSize: size,
        status: "PROCESSING",
      },
    });

    // 1a. Enhance prompt with LLM (free Doubao Lite)
    let enhancedPrompt: string;
    try {
      enhancedPrompt = await enhancePrompt(prompt, style);
      await prisma.generationRecord.update({ where: { id: record.id }, data: { enhancedPrompt } });
    } catch {
      enhancedPrompt = promptBase;
    }

    // 1b. Generate image with Seedream 4.0
    let imageResult;
    try {
      imageResult = await generateImage(enhancedPrompt, size);
    } catch (e: any) {
      await prisma.generationRecord.update({ where: { id: record.id }, data: { status: "FAILED" } });
      return NextResponse.json({ error: `生图失败: ${e.message}`, recordId: record.id }, { status: 500 });
    }

    // 2. Store in MinIO
    let storedUrl: string;
    try {
      const filename = `${record.id}_${Date.now()}.png`;
      storedUrl = await uploadImage(imageResult.imageUrl, filename);
    } catch {
      storedUrl = imageResult.imageUrl; // Fallback: use original URL if MinIO fails
    }

    // 3. Update record
    await prisma.generationRecord.update({
      where: { id: record.id },
      data: { imageUrl: storedUrl, status: "COMPLETED", seed: imageResult.seed, enhancedPrompt },
    });

    // Audit log
    await prisma.auditLog.create({
      data: { userId, action: "generate_image", detail: JSON.stringify({ recordId: record.id, templateId, size }), ip: req.headers.get("x-forwarded-for") || undefined },
    }).catch(() => {});

    return NextResponse.json({ recordId: record.id, status: "COMPLETED", imageUrl: storedUrl });
  } catch (e: any) {
    console.error(e);
    return NextResponse.json({ error: `服务器错误: ${e.message}` }, { status: 500 });
  }
}
