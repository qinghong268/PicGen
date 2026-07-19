import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";

export async function POST(req: Request) {
  try {
    const { email, password, name } = await req.json();
    const account = (email || "").trim();
    if (!account) return NextResponse.json({ error: "请输入账号" }, { status: 400 });
    if (!password || password.length < 6) return NextResponse.json({ error: "密码至少 6 位" }, { status: 400 });

    const existing = await prisma.user.findUnique({ where: { email: account } });
    if (existing) return NextResponse.json({ error: "该账号已被注册" }, { status: 409 });

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: { email: account, password: hashedPassword, name: name || account, quotaDate: today },
      select: { id: true, email: true, name: true, role: true, dailyQuota: true },
    });

    return NextResponse.json({ user }, { status: 201 });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "服务器错误" }, { status: 500 });
  }
}
