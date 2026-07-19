import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { enhancePrompt } from "@/lib/llm-enhancer";
import { generateImage } from "@/lib/image-generator";
import { uploadImage } from "@/lib/storage";
import { checkQuota } from "@/lib/quota";
import { getUserSubscription } from "@/lib/subscription";
import { assertBatchRequest } from "@/lib/batch";
import { randomUUID } from "crypto";

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "请先登录" }, { status: 401 });

    const userId = (session.user as any).id;
    const { templateId, prompt, size = "1024x1024", count: rawCount } = await req.json();

    if (!prompt || !prompt.trim()) return NextResponse.json({ error: "请输入关键词或提示词" }, { status: 400 });

    const quota = await checkQuota(userId);
    const sub = await getUserSubscription(userId);
    const maxBatch = sub.plan.maxBatch ?? 1;
    const batchCheck = assertBatchRequest(rawCount, maxBatch, quota.remaining);
    if (!batchCheck.ok) {
      return NextResponse.json({ error: batchCheck.error }, { status: batchCheck.status });
    }
    const count = batchCheck.count;
    const batchId = count > 1 ? randomUUID() : null;

    let style = "general";
    let promptBase = prompt;
    if (templateId) {
      const template = await prisma.promptTemplate.findUnique({ where: { id: templateId } });
      if (template) {
        style = template.name;
        promptBase = template.promptBase.replace("{keyword}", prompt);
      }
    }

    let enhancedPrompt: string;
    try {
      enhancedPrompt = await enhancePrompt(prompt, style, userId);
    } catch {
      enhancedPrompt = promptBase;
    }

    const completedIds: string[] = [];
    let firstId = "";
    let lastUrl: string | null = null;
    let lastError: string | null = null;

    for (let i = 0; i < count; i++) {
      const record = await prisma.generationRecord.create({
        data: {
          userId,
          templateId: templateId || null,
          originalPrompt: prompt,
          enhancedPrompt,
          imageSize: size,
          status: "PROCESSING",
          batchId,
        },
      });
      if (!firstId) firstId = record.id;

      try {
        const vary = count > 1 ? `, variation ${i + 1} of ${count}, slight composition shift` : "";
        const imageResult = await generateImage(enhancedPrompt + vary, size, userId);
        let storedUrl: string;
        try {
          const filename = `${record.id}_${Date.now()}.png`;
          storedUrl = await uploadImage(imageResult.imageUrl, filename);
        } catch {
          storedUrl = imageResult.imageUrl;
        }
        await prisma.generationRecord.update({
          where: { id: record.id },
          data: {
            imageUrl: storedUrl,
            status: "COMPLETED",
            seed: imageResult.seed,
            enhancedPrompt,
            modelName:
              imageResult.modelId ||
              process.env.ARK_IMAGE_MODEL ||
              "doubao-seedream-4-0-250828",
          },
        });
        completedIds.push(record.id);
        lastUrl = storedUrl;
      } catch (e: any) {
        lastError = e.message || "生图失败";
        await prisma.generationRecord.update({
          where: { id: record.id },
          data: { status: "FAILED" },
        });
      }
    }

    await prisma.auditLog
      .create({
        data: {
          userId,
          action: "generate_image",
          detail: JSON.stringify({ recordId: firstId, batchId, count, completed: completedIds.length, templateId, size }),
          ip: req.headers.get("x-forwarded-for") || undefined,
        },
      })
      .catch(() => {});

    if (completedIds.length === 0) {
      return NextResponse.json(
        { error: `生图失败: ${lastError || "未知错误"}`, recordId: firstId, batchId },
        { status: 500 }
      );
    }

    return NextResponse.json({
      recordId: completedIds[0] || firstId,
      batchId,
      count: completedIds.length,
      status: "COMPLETED",
      imageUrl: lastUrl,
      partial: completedIds.length < count,
    });
  } catch (e: any) {
    console.error(e);
    return NextResponse.json({ error: `服务器错误: ${e.message}` }, { status: 500 });
  }
}
