import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const adminHash = await bcrypt.hash("admin123", 10);
  await prisma.user.upsert({
    where: { email: "admin" },
    update: { dailyQuota: 999 },
    create: {
      email: "admin",
      password: adminHash,
      name: "管理员",
      role: "ADMIN",
      dailyQuota: 999,
    },
  });

  const userHash = await bcrypt.hash("demo123", 10);
  await prisma.user.upsert({
    where: { email: "demo" },
    update: { dailyQuota: 30 },
    create: {
      email: "demo",
      password: userHash,
      name: "Demo 用户",
      role: "USER",
      dailyQuota: 30,
    },
  });

  await prisma.subscriptionPlan.deleteMany();
  await prisma.subscriptionPlan.createMany({
    data: [
      {
        name: "Free",
        price: 0,
        dailyQuota: 30,
        maxBatch: 1,
        features: JSON.stringify([
          "买断免费档",
          "BYOK 自备 API Key",
          "文生图 + 快速出图",
          "每日 30 张公平额度",
          "单次 1 张",
        ]),
        sortOrder: 1,
      },
      {
        name: "Pro",
        price: 14900,
        dailyQuota: 200,
        maxBatch: 4,
        features: JSON.stringify([
          "买断 ¥149",
          "全部 Free 能力",
          "图生图 + 反推提示词",
          "对话精修",
          "每日 200 张 / 单次最多 4 张",
          "收藏与分享",
        ]),
        sortOrder: 2,
      },
      {
        name: "Enterprise",
        price: 49900,
        dailyQuota: 1000,
        maxBatch: 8,
        features: JSON.stringify([
          "买断 ¥499",
          "全部 Pro 能力",
          "批量略作差异",
          "统计看板",
          "每日 1000 张 / 单次最多 8 张",
        ]),
        sortOrder: 3,
      },
    ],
  });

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
      description: "暖色美食摄影，适合探店/食谱笔记",
      category: "cover",
      size: "960x1280",
      promptBase:
        "Xiaohongshu food cover 3:4, warm golden hour food photography, shallow depth of field, rustic table, soft diffused light, appetizing hero dish themed {keyword}, cozy atmosphere, title space at top, high resolution",
      sortOrder: 3,
    },
    {
      name: "极简品牌杂志",
      description: "高级留白杂志感，适合品牌/设计/读书",
      category: "cover",
      size: "1024x1024",
      promptBase:
        "Minimalist magazine brand cover 1:1, creamy white background, single object focus for {keyword}, sophisticated soft shadow, luxury editorial, ample negative space, refined neutral palette",
      sortOrder: 4,
    },
    {
      name: "夏日活力旅行",
      description: "高饱和户外活力，适合旅行/运动",
      category: "cover",
      size: "960x1280",
      promptBase:
        "Vibrant summer travel cover 3:4, saturated colors, natural sunlight, outdoor lifestyle scene about {keyword}, energetic composition, blue sky accents, clear subject, top safe area for title",
      sortOrder: 5,
    },
    {
      name: "知识效率卡片",
      description: "职场/知识类信息卡片风，适合干货笔记",
      category: "cover",
      size: "960x1280",
      promptBase:
        "Knowledge card Xiaohongshu cover 3:4, clean desk flat-lay, soft daylight, notebook laptop and subtle icons related to {keyword}, cool blue-white productivity aesthetic, large top blank for bold title, neat and professional",
      sortOrder: 6,
    },
  ];
  for (const tpl of templates) {
    await prisma.promptTemplate.create({ data: tpl });
  }

  console.log("Seed complete: users + buyout plans + 6 templates");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
