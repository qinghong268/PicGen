import { NextRequest, NextResponse } from "next/server";
import { guessImageContentType, readUpload } from "@/lib/storage";

export async function GET(
  _req: NextRequest,
  { params }: { params: { filename: string } }
) {
  try {
    const buffer = await readUpload(params.filename);
    if (!buffer) {
      return NextResponse.redirect(
        `https://placehold.co/1024x1024/4F46E5/FFFFFF?text=Image+Not+Found`
      );
    }

    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        "Content-Type": guessImageContentType(params.filename),
        "Cache-Control": "public, max-age=86400, immutable",
      },
    });
  } catch (e: any) {
    console.error("Image proxy error:", e.message);
    return NextResponse.redirect(
      `https://placehold.co/1024x1024/4F46E5/FFFFFF?text=Image+Not+Found`
    );
  }
}
