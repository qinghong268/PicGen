# PicGen 买断授权码

- **正式售卖**请设置自己的 `LICENSE_SECRET` 后批量生成：
  `node scripts/generate-license.mjs --plan pro --count 100 --out .agent-scratch/codes-pro.txt`
- 无参数运行本脚本会写入本目录 demo 试用码（仅开发/演示密钥）
- 客户在「设置 → 套餐」粘贴授权码激活（不可点选白嫖升档）
- 客户自备 API Key（BYOK），Token 自付

| 档位 | 买断价 | 文件 |
|------|--------|------|
| Free | ¥0 | demo-free.txt |
| Pro | ¥149 | demo-pro.txt |
| Enterprise | ¥499 | demo-enterprise.txt |
