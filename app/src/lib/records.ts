import { randomBytes } from "crypto";

const VALID_TYPES = new Set(["text2img", "img2img", "reverse-prompt"]);

export type RecordsQueryParams = {
  userId: string;
  q?: string | null;
  favorite?: string | null;
  type?: string | null;
};

/** Prisma where clause for history list filters. */
export function buildRecordsWhere(params: RecordsQueryParams): Record<string, unknown> {
  const where: Record<string, unknown> = { userId: params.userId };

  if (params.type && VALID_TYPES.has(params.type)) {
    where.type = params.type;
  }

  if (params.favorite === "1" || params.favorite === "true") {
    where.isFavorite = true;
  }

  const q = params.q?.trim();
  if (q) {
    // SQLite: Prisma does not support `mode: "insensitive"` on StringFilter
    where.OR = [
      { originalPrompt: { contains: q } },
      { enhancedPrompt: { contains: q } },
      { note: { contains: q } },
    ];
  }

  return where;
}

/** Opaque 32-char hex share token. */
export function generateShareToken(): string {
  return randomBytes(16).toString("hex");
}

export type StatsRecordInput = {
  createdAt: Date;
  templateId: string | null;
  templateName?: string | null;
  status?: string;
};

export type WeeklyStats = {
  weekCount: number;
  topTemplates: { templateId: string; name: string; count: number }[];
};

const MS_DAY = 24 * 60 * 60 * 1000;

/** Aggregate last-7-days COMPLETED counts and top templates. */
export function aggregateWeeklyStats(
  records: StatsRecordInput[],
  now: Date = new Date()
): WeeklyStats {
  const cutoff = new Date(now.getTime() - 7 * MS_DAY);
  const inWeek = records.filter(
    (r) => r.status === "COMPLETED" && r.createdAt >= cutoff && r.createdAt <= now
  );

  const counts = new Map<string, { templateId: string; name: string; count: number }>();
  for (const r of inWeek) {
    if (!r.templateId) continue;
    const cur = counts.get(r.templateId);
    if (cur) {
      cur.count += 1;
    } else {
      counts.set(r.templateId, {
        templateId: r.templateId,
        name: r.templateName || r.templateId,
        count: 1,
      });
    }
  }

  const topTemplates = Array.from(counts.values()).sort((a, b) => b.count - a.count);

  return { weekCount: inWeek.length, topTemplates };
}

/** Minimal ZIP (STORE only) — no compression deps. */
export function buildStoreZip(entries: { name: string; data: Buffer }[]): Buffer {
  const parts: Buffer[] = [];
  const central: Buffer[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBuf = Buffer.from(entry.name, "utf8");
    const crc = crc32(entry.data);
    const local = Buffer.alloc(30 + nameBuf.length);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0, 6);
    local.writeUInt16LE(0, 8); // store
    local.writeUInt16LE(0, 10);
    local.writeUInt16LE(0, 12);
    local.writeUInt32LE(crc >>> 0, 14);
    local.writeUInt32LE(entry.data.length, 18);
    local.writeUInt32LE(entry.data.length, 22);
    local.writeUInt16LE(nameBuf.length, 26);
    local.writeUInt16LE(0, 28);
    nameBuf.copy(local, 30);

    parts.push(local, entry.data);

    const cen = Buffer.alloc(46 + nameBuf.length);
    cen.writeUInt32LE(0x02014b50, 0);
    cen.writeUInt16LE(20, 4);
    cen.writeUInt16LE(20, 6);
    cen.writeUInt16LE(0, 8);
    cen.writeUInt16LE(0, 10);
    cen.writeUInt16LE(0, 12);
    cen.writeUInt16LE(0, 14);
    cen.writeUInt32LE(crc >>> 0, 16);
    cen.writeUInt32LE(entry.data.length, 20);
    cen.writeUInt32LE(entry.data.length, 24);
    cen.writeUInt16LE(nameBuf.length, 28);
    cen.writeUInt16LE(0, 30);
    cen.writeUInt16LE(0, 32);
    cen.writeUInt16LE(0, 34);
    cen.writeUInt16LE(0, 36);
    cen.writeUInt32LE(0, 38);
    cen.writeUInt32LE(offset, 42);
    nameBuf.copy(cen, 46);
    central.push(cen);

    offset += local.length + entry.data.length;
  }

  const centralBuf = Buffer.concat(central);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(0, 4);
  end.writeUInt16LE(0, 6);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(centralBuf.length, 12);
  end.writeUInt32LE(offset, 16);
  end.writeUInt16LE(0, 20);

  return Buffer.concat([...parts, centralBuf, end]);
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let j = 0; j < 8; j++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
