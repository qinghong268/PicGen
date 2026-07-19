import { NextResponse } from "next/server";
import { saveUploadBuffer } from "@/lib/storage";

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File;

    if (!file) {
      return NextResponse.json({ error: "请上传文件" }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const filename = `${Date.now()}_${file.name || "upload"}`;
    const url = await saveUploadBuffer(buffer, filename);

    return NextResponse.json({ url });
  } catch (e: any) {
    console.error("Upload error:", e.message);
    return NextResponse.json({ error: "上传失败" }, { status: 500 });
  }
}
