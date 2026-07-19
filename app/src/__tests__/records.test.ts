describe("buildRecordsWhere", () => {
  it("scopes by userId and optional type / favorite / q", async () => {
    const { buildRecordsWhere } = await import("@/lib/records");

    expect(buildRecordsWhere({ userId: "u1" })).toEqual({ userId: "u1" });

    expect(buildRecordsWhere({ userId: "u1", type: "img2img" })).toEqual({
      userId: "u1",
      type: "img2img",
    });

    expect(buildRecordsWhere({ userId: "u1", type: "bogus" })).toEqual({ userId: "u1" });

    expect(buildRecordsWhere({ userId: "u1", favorite: "1" })).toEqual({
      userId: "u1",
      isFavorite: true,
    });
    expect(buildRecordsWhere({ userId: "u1", favorite: "true" })).toEqual({
      userId: "u1",
      isFavorite: true,
    });
    expect(buildRecordsWhere({ userId: "u1", favorite: "0" })).toEqual({ userId: "u1" });

    const withQ = buildRecordsWhere({ userId: "u1", q: "  封面  " });
    expect(withQ.userId).toBe("u1");
    expect(withQ.OR).toEqual([
      { originalPrompt: { contains: "封面", mode: "insensitive" } },
      { enhancedPrompt: { contains: "封面", mode: "insensitive" } },
      { note: { contains: "封面", mode: "insensitive" } },
    ]);

    const combined = buildRecordsWhere({
      userId: "u1",
      type: "text2img",
      favorite: "1",
      q: "海",
    });
    expect(combined).toMatchObject({
      userId: "u1",
      type: "text2img",
      isFavorite: true,
    });
    expect(combined.OR).toHaveLength(3);
  });
});

describe("generateShareToken", () => {
  it("returns a 32-char hex token", async () => {
    const { generateShareToken } = await import("@/lib/records");
    const token = generateShareToken();
    expect(token).toMatch(/^[a-f0-9]{32}$/);
    expect(generateShareToken()).not.toBe(token);
  });
});

describe("aggregateWeeklyStats", () => {
  it("counts week records and ranks templates", async () => {
    const { aggregateWeeklyStats } = await import("@/lib/records");
    const now = new Date("2026-07-19T12:00:00.000Z"); // Sunday
    const records = [
      {
        createdAt: new Date("2026-07-18T10:00:00.000Z"),
        templateId: "t1",
        templateName: "小红书竖版",
        status: "COMPLETED",
      },
      {
        createdAt: new Date("2026-07-17T10:00:00.000Z"),
        templateId: "t1",
        templateName: "小红书竖版",
        status: "COMPLETED",
      },
      {
        createdAt: new Date("2026-07-16T10:00:00.000Z"),
        templateId: "t2",
        templateName: "方图",
        status: "COMPLETED",
      },
      {
        createdAt: new Date("2026-07-10T10:00:00.000Z"), // before week window
        templateId: "t1",
        templateName: "小红书竖版",
        status: "COMPLETED",
      },
      {
        createdAt: new Date("2026-07-18T11:00:00.000Z"),
        templateId: null,
        templateName: null,
        status: "FAILED",
      },
    ];

    const stats = aggregateWeeklyStats(records, now);
    expect(stats.weekCount).toBe(3); // only COMPLETED in last 7 days
    expect(stats.topTemplates).toEqual([
      { templateId: "t1", name: "小红书竖版", count: 2 },
      { templateId: "t2", name: "方图", count: 1 },
    ]);
  });
});
