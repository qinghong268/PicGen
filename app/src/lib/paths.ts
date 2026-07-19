import path from "path";
import fs from "fs";

export function getDataDir(): string {
  if (process.env.PICGEN_DATA_DIR) return path.resolve(process.env.PICGEN_DATA_DIR);
  // next/prisma cwd 通常是 app/
  return path.resolve(process.cwd(), "..", "data");
}

export function getDbPath(): string {
  return path.join(getDataDir(), "picgen.db");
}

export function getUploadsDir(): string {
  return path.join(getDataDir(), "uploads");
}

export function ensureDataDirs(): void {
  fs.mkdirSync(getUploadsDir(), { recursive: true });
}
