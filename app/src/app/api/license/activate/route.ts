import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { activateLicenseCode, licenseSecret } from "@/lib/activate-license";

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "请先登录" }, { status: 401 });
    const { code } = await req.json();
    if (!code || typeof code !== "string") {
      return NextResponse.json({ error: "请填写授权码" }, { status: 400 });
    }
    const sub = await activateLicenseCode((session.user as any).id, code.trim(), licenseSecret());
    return NextResponse.json({
      subscription: sub,
      message: `已激活买断套餐：${sub.plan.name}`,
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message || "激活失败" }, { status: 400 });
  }
}
