import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  // 移除旧管理员账号（本地交付不再提供）
  const admin = await prisma.user.findUnique({ where: { email: "admin" } });
  if (admin) {
    await prisma.generationRecord.deleteMany({ where: { userId: admin.id } });
    await prisma.licenseActivation.deleteMany({ where: { userId: admin.id } });
    await prisma.promptSession.deleteMany({ where: { userId: admin.id } });
    await prisma.providerConfig.deleteMany({ where: { userId: admin.id } });
    await prisma.modelBinding.deleteMany({ where: { userId: admin.id } });
    await prisma.userSubscription.deleteMany({ where: { userId: admin.id } });
    await prisma.user.delete({ where: { id: admin.id } });
  }

  await prisma.userSubscription.deleteMany();
  await prisma.subscriptionPlan.deleteMany();
  await prisma.subscriptionPlan.createMany({
    data: [
      {
        name: "Free",
        price: 0,
        dailyQuota: 30,
        maxBatch: 1,
        maxUsers: 1,
        features: JSON.stringify([
          "买断免费档",
          "须自备 API Key（BYOK）",
          "本机账号上限 1",
          "文生图 + 快速出图",
          "每日 30 张 / 单次 1 张",
        ]),
        sortOrder: 1,
      },
      {
        name: "Pro",
        price: 14900,
        dailyQuota: 200,
        maxBatch: 4,
        maxUsers: 5,
        features: JSON.stringify([
          "买断 ¥149",
          "须自备 API Key（BYOK）",
          "本机账号上限 5",
          "图生图 + 反推 + 精修",
          "每日 200 / 单次 4 张",
        ]),
        sortOrder: 2,
      },
      {
        name: "Enterprise",
        price: 49900,
        dailyQuota: 1000,
        maxBatch: 8,
        maxUsers: 20,
        features: JSON.stringify([
          "买断 ¥499",
          "须自备 API Key（BYOK）",
          "本机账号上限 20",
          "批量差异 + 统计",
          "每日 1000 / 单次 8 张",
        ]),
        sortOrder: 3,
      },
    ],
  });

  const free = await prisma.subscriptionPlan.findFirst({ where: { name: "Free" } });
  const localHash = await bcrypt.hash("local123", 10);
  const local = await prisma.user.upsert({
    where: { email: "local" },
    update: { role: "OWNER", name: "本机账号", dailyQuota: free?.dailyQuota ?? 30 },
    create: {
      id: "user-local-owner",
      email: "local",
      password: localHash,
      name: "本机账号",
      role: "OWNER",
      dailyQuota: free?.dailyQuota ?? 30,
    },
  });
  if (free) {
    await prisma.userSubscription.upsert({
      where: { userId: local.id },
      create: { userId: local.id, planId: free.id, status: "ACTIVE" },
      update: { planId: free.id, status: "ACTIVE" },
    });
  }

  // 不再 seed demo/admin；仅保留本机主账号

  await prisma.promptTemplate.deleteMany();
  const templates = [
    {
      name: "小红书清新生活",
      description: "自然光、浅色留白，适合生活方式/美妆/穿搭封面（3:4）",
      category: "cover",
      size: "960x1280",
      promptBase:
        "Xiaohongshu vertical cover 3:4, soft natural window light, light beige or cream background, single clear subject about {keyword}, minimal props, large empty space at top third for title safe area, clean lifestyle photography, high detail, no watermark",
      sortOrder: 1,
    },
    {
      name: "公众号科技专业",
      description: "蓝白科技感横图，适合科技/商业头条（约 2.35:1）",
      category: "cover",
      size: "1280x544",
      promptBase:
        "WeChat official account headline cover wide 2.35:1, clean modern tech editorial, deep blue and white palette, subtle geometric light, central safe zone for topic {keyword}, professional corporate style, sharp, no cluttered text baked in",
      sortOrder: 2,
    },
    {
      name: "美食暖色探店",
      description: "暖色食欲向，适合探店/菜品竖版封面",
      category: "cover",
      size: "960x1280",
      promptBase:
        "Food lifestyle cover vertical 3:4, warm amber lighting, appetizing {keyword}, shallow depth of field, cozy restaurant atmosphere, soft bokeh, top text safe margin, high resolution",
      sortOrder: 3,
    },
    {
      name: "极简品牌杂志",
      description: "杂志大片感，适合品牌/时装方图",
      category: "cover",
      size: "1024x1024",
      promptBase:
        "Editorial magazine cover square 1:1, minimal luxury brand aesthetic, subject {keyword}, negative space, refined typography-safe area, soft studio light, print-like grain subtle, high fashion",
      sortOrder: 4,
    },
    {
      name: "夏日活力旅行",
      description: "高饱和旅行感，适合出行攻略封面",
      category: "cover",
      size: "960x1280",
      promptBase:
        "Summer travel cover vertical 3:4, vibrant sunny colors, scene about {keyword}, energetic but clean composition, sky or sea backdrop, leave upper third clear for title, sharp details",
      sortOrder: 5,
    },
    {
      name: "职场效率知识卡",
      description: "简洁知识向，适合职场/效率内容",
      category: "cover",
      size: "1024x1024",
      promptBase:
        "Knowledge card cover square 1:1, clean desk flat lay, theme {keyword}, soft daylight, organized stationery, ample blank area for headline, modern productivity aesthetic, no busy clutter",
      sortOrder: 6,
    },
  ];
  await prisma.promptTemplate.createMany({ data: templates });

  console.log("Seed complete: local owner + buyout plans + templates");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
