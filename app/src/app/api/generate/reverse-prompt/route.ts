import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { reversePrompt } from "@/lib/reverse-prompt";

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "请先登录" }, { status: 401 });

    const userId = (session.user as any).id;
    const { imageUrl } = await req.json();
    if (!imageUrl) return NextResponse.json({ error: "请提供图片 URL" }, { status: 400 });

    const result = await reversePrompt(imageUrl, userId);

    // Store truncated sourceImageUrl to avoid massive data URLs in DB
    const srcUrl = imageUrl.startsWith("data:") ? imageUrl.substring(0, 100) + "..." : imageUrl;

    await prisma.generationRecord.create({
      data: {
        userId,
        originalPrompt: "Reverse prompt analysis",
        enhancedPrompt: result.prompt,
        imageUrl: srcUrl,
        status: "COMPLETED",
        type: "reverse-prompt",
        sourceImageUrl: srcUrl,
        imageSize: "512x512",
      },
    });

    return NextResponse.json({ result });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
