import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getUserSubscription } from "@/lib/subscription";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "请先登录" }, { status: 401 });
    const sub = await getUserSubscription((session.user as any).id);
    return NextResponse.json({ subscription: sub });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

/** 升档请使用 POST /api/license/activate，禁止点选白嫖 */
export async function POST() {
  return NextResponse.json(
    { error: "请使用授权码激活套餐（设置页粘贴 licenses 中的码）" },
    { status: 403 }
  );
}
