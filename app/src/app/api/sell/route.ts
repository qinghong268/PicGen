import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { loadSellConfig } from "@/lib/sell-config";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "请先登录" }, { status: 401 });
  }

  const config = loadSellConfig();
  return NextResponse.json({
    buyUrlPro: config.buyUrlPro,
    buyUrlEnterprise: config.buyUrlEnterprise,
    supportNote: config.supportNote,
  });
}
