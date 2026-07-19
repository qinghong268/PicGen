# 豆包模型选型与降级策略

**项目：** PicGen  
**AI 提供商：** 火山引擎（Ark Platform）  
**日期：** 2026-07-16

---

## 模型选型表（V2）

| 环节 | 模型 | API 端点 | 输入 | 输出 | 单价 |
|------|------|---------|------|------|------|
| 提示词增强 | **Doubao-Lite-4k**（豆包 LLM） | `/chat/completions` | 中文关键词 + 风格描述 | 50-100 词英文 SD prompt | **免费** |
| 文生图 | **Seedream 4.0** | `/images/generations` | English prompt + 尺寸 | PNG/JPEG 图片 URL | **~0.3 元/张** |
| 图生图（V2） | **Seedream 4.0** + `image` 参数 | `/images/generations` | 源图 URL + prompt + 尺寸 | 换背景后的场景图 | **~0.3 元/张** |
| 图片反推（V2） | **Doubao-Vision-Pro-32k** | `/chat/completions` | 图片 URL + 分析指令 | JSON {style, composition, colors, prompt} | ~0.01 元/次 |

---

## 为何选 Seedream 4.0（不选其它）

| 模型 | 优势 | 劣势 | 不选理由 |
|------|------|------|----------|
| **Seedream 4.0** | 1 个模型覆盖 5 种自媒体风格；prompt 理解强；3-8s 出图 | 无免费额度 | — |
| Seedream 3.0 Lite | 速度 1-3s，更快 | 细节略逊，复杂构图不达标准 | MVP 品质要求 = 付费用户能接受 |
| Seedream 5.0 Pro | 最新最强 | 刚发布，API 不稳定；成本未知 | 风险高于收益 |
| HiDream | 写实/摄影风格强 | 风格窄；5-10s 慢 | 自媒体封面不需要超写实 |
| Stable Diffusion（自部署） | 完全免费 | 需要 GPU 自部署机器 | 违背 MVP 简单原则 |

**结论：Seedream 4.0 是甜点——质量够、速度快、成本可接受、API 成熟。**

---

## 为何选 Doubao-Lite-4k（不选其它 LLM）

| LLM | 免费？ | 中文理解 | 不选理由 |
|-----|--------|---------|----------|
| **Doubao-Lite-4k** | 免费 | 原生中文 | — |
| Doubao-Pro | 付费 | 更好 | 没必要，“增强提示词”场景 Lite 够用 |
| GPT-4o-mini | 付费 | 英文为主 | 跨服务增加延迟和复杂度 |
| 不用 LLM（规则增强） | 免费 | — | 质量差，只是拼字符串 |

---

## 降级策略

### 层级 1：LLM 增强失败 → 规则回退

```
火山引擎 API Key 为空 或 API 报错
  → 不使用 LLM 增强
  → 使用规则拼接：<模板 promptBase: {keyword}> + "high quality, 4k, professional"
  → 生图继续（只是 prompt 质量下降）
```

实现位置：`src/lib/llm-enhancer.ts`，`apiKey` 为空时直接返回规则拼接结果。

### 层级 2：Seedream 生图失败 → 占位图

```
VOLCANO_ARK_API_KEY 为空 或 API 报错
  → 返回 placehold.co 占位图
  → 记录 status = COMPLETED（含 mock 标记）
  → 种子值随机生成
```

实现位置：`src/lib/image-generator.ts`，`apiKey` 为空时返回 `https://placehold.co/{w}x{h}/4F46E5/FFFFFF?text=PicGen+Demo`。

### 层级 3：所有降级前的用户错误

```
- 配额不足 → 429 "今日生图额度已用完"
- prompt 为空 → 400 "请输入关键词或提示词"
- 未登录 → 401 "请先登录"
```

---

## 配置方式

| 环境变量 | 默认值 | 说明 |
|----------|--------|------|
| `VOLCANO_ARK_API_KEY` | （空） | 空 = mock 模式 |
| `VOLCANO_ARK_BASE_URL` | `https://ark.cn-beijing.volces.com/api/v3` | 火山引擎北京节点 |
| `VOLCANO_MODEL_ID` | `doubao-lite-4k` | 提示词增强用模型 |

---

## 未来模型扩展（V3+）

| 功能 | 推荐模型 | 理由 |
|------|---------|------|
| 多尺寸精细控制 | Seedream 5.0（待稳定） | 竖版/横版封面专项优化 |
| 低成本预览 | Seedream 3.0 Lite | 快速预览模式（1-3s） |
| LiteLLM 网关 | 统一接入层 + 多 provider 路由 | 审计 / 鉴权 / 限流 / 计费 |

## V2 新增的降级策略

### 层级 4：图生图降级
```
VOLCANO_ARK_API_KEY 为空
  → placehold.co 生成占位图（粉色调，标记"PicGen+Img2Img"）
  → 流程继续（记录 type="img2img" 写 DB）
实现位置：src/lib/image-to-image.ts
```

### 层级 5：反推提示词降级
```
VOLCANO_ARK_API_KEY 为空 或 Vision API 错误
  → 返回预设 mock 分析结果（暖色极简风格）
  → 流程继续（不阻塞用户）
实现位置：src/lib/reverse-prompt.ts
```
