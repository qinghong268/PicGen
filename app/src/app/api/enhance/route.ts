import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { enhancePrompt } from "@/lib/llm-enhancer";

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    const userId = session?.user ? (session.user as { id?: string }).id : undefined;

    const { keyword, style } = await req.json();
    if (!keyword) return NextResponse.json({ error: "请输入关键词" }, { status: 400 });

    const styleName = style || "generic";
    const enhanced = await enhancePrompt(keyword.trim(), styleName, userId);

    return NextResponse.json({ keyword: keyword.trim(), style: styleName, enhanced });
  } catch (e: any) {
    return NextResponse.json({ error: `增强失败: ${e.message}` }, { status: 500 });
  }
}
