/**
 * Tests for image-to-image generation
 * Run: npx jest src/__tests__/img2img.test.ts
 */

// Mock declarations
jest.mock("@/lib/prisma", () => ({
  prisma: {
    user: { findUnique: jest.fn(), update: jest.fn() },
    generationRecord: { create: jest.fn(), update: jest.fn(), findMany: jest.fn(), count: jest.fn() },
    auditLog: { create: jest.fn() },
    promptTemplate: { findUnique: jest.fn() },
  },
}));

jest.mock("@/lib/auth", () => ({
  authOptions: {},
}));

jest.mock("@/lib/storage", () => ({
  uploadImage: jest.fn().mockResolvedValue("https://minio.example.com/images/test.png"),
}));

jest.mock("next-auth", () => ({
  getServerSession: jest.fn(),
}));

jest.mock("@/lib/quota", () => ({
  checkQuota: jest.fn(),
  consumeQuota: jest.fn(),
}));

describe("Image-to-Image Generation", () => {
  describe("generateImageToImage function", () => {
    it("returns mock image when no API key is configured", async () => {
      const originalKey = process.env.VOLCANO_ARK_API_KEY;
      const originalArk = process.env.ARK_API_KEY;
      delete process.env.VOLCANO_ARK_API_KEY;
      delete process.env.ARK_API_KEY;
      jest.resetModules();

      const { generateImageToImage } = await import("@/lib/image-to-image");

      const result = await generateImageToImage(Buffer.from("fake-png"), "产品摆拍", "1024x1024");
      expect(typeof result.imageUrl).toBe("string");
      expect(result.imageUrl).toContain("placehold.co");
      expect(typeof result.seed).toBe("number");

      if (originalKey) process.env.VOLCANO_ARK_API_KEY = originalKey;
      if (originalArk) process.env.ARK_API_KEY = originalArk;
    });
  });

  describe("POST /api/generate/img2img", () => {
    it("rejects unauthenticated requests with 401", async () => {
      const { getServerSession } = await import("next-auth");
      (getServerSession as jest.Mock).mockResolvedValueOnce(null);

      const { POST } = await import("@/app/api/generate/img2img/route");

      const req = new Request("http://localhost/api/generate/img2img", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sourceImageUrl: "https://example.com/img.jpg", prompt: "test" }),
      });

      const res = await POST(req);
      expect(res.status).toBe(401);

      const json = await res.json();
      expect(json.error).toBeDefined();
    });

    it("rejects requests without image URL with 400", async () => {
      const { getServerSession } = await import("next-auth");
      (getServerSession as jest.Mock).mockResolvedValueOnce({
        user: { id: "user-1", email: "test@test.com" },
      });

      const { POST } = await import("@/app/api/generate/img2img/route");

      const req = new Request("http://localhost/api/generate/img2img", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: "test" }),
      });

      const res = await POST(req);
      expect(res.status).toBe(400);

      const json = await res.json();
      expect(json.error).toContain("上传");
    });

    it("rejects requests without prompt with 400", async () => {
      const { getServerSession } = await import("next-auth");
      (getServerSession as jest.Mock).mockResolvedValueOnce({
        user: { id: "user-1", email: "test@test.com" },
      });

      const { POST } = await import("@/app/api/generate/img2img/route");

      const req = new Request("http://localhost/api/generate/img2img", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sourceImageUrl: "https://example.com/img.jpg" }),
      });

      const res = await POST(req);
      expect(res.status).toBe(400);

      const json = await res.json();
      expect(json.error).toContain("描述");
    });

    it("checks quota and rejects if remaining is 0", async () => {
      const { getServerSession } = await import("next-auth");
      (getServerSession as jest.Mock).mockResolvedValueOnce({
        user: { id: "user-1", email: "test@test.com" },
      });

      const { checkQuota } = await import("@/lib/quota");
      (checkQuota as jest.Mock).mockResolvedValueOnce({ dailyQuota: 10, used: 10, remaining: 0 });

      const { POST } = await import("@/app/api/generate/img2img/route");

      const req = new Request("http://localhost/api/generate/img2img", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sourceImageUrl: "https://example.com/img.jpg", prompt: "test" }),
      });

      const res = await POST(req);
      expect(res.status).toBe(429);
    });
  });
});
