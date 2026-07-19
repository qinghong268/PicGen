import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { createLocalAccount } from "@/lib/accounts";

/** 公开注册已关闭；请登录后在「账号管理」创建（受人数上限约束） */
export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json(
        { error: "请先使用本机账号进入，再在设置 → 账号管理中新建账号" },
        { status: 401 }
      );
    }
    const { email, password, name } = await req.json();
    const user = await createLocalAccount({ email, password, name });
    return NextResponse.json({ user }, { status: 201 });
  } catch (e: any) {
    const msg = e.message || "注册失败";
    const status = msg.includes("上限") ? 403 : msg.includes("已") ? 409 : 400;
    return NextResponse.json({ error: msg }, { status });
  }
}
