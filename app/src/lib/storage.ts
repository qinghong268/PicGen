import path from "path";
import fs from "fs";
import { ensureDataDirs, getUploadsDir } from "@/lib/paths";

function contentTypeFor(filename: string): string {
  const ext = path.extname(filename).toLowerCase();
  if (ext === ".jpg" || ext === ".jpeg") return "image/jpeg";
  if (ext === ".webp") return "image/webp";
  if (ext === ".gif") return "image/gif";
  return "image/png";
}

export async function saveUploadBuffer(buf: Buffer, filename: string): Promise<string> {
  ensureDataDirs();
  const safeName = path.basename(filename);
  const filePath = path.join(getUploadsDir(), safeName);
  await fs.promises.writeFile(filePath, buf);
  return `/api/images/${safeName}`;
}

export async function readUpload(filename: string): Promise<Buffer | null> {
  const safeName = path.basename(filename);
  const filePath = path.join(getUploadsDir(), safeName);
  try {
    return await fs.promises.readFile(filePath);
  } catch {
    return null;
  }
}

export async function uploadImage(imageUrl: string, filename: string): Promise<string> {
  const response = await fetch(imageUrl);
  if (!response.ok) throw new Error(`Failed to download image: ${response.status}`);
  const buffer = Buffer.from(await response.arrayBuffer());
  return saveUploadBuffer(buffer, filename);
}

export function guessImageContentType(filename: string): string {
  return contentTypeFor(filename);
}
