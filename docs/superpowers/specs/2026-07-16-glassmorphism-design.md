# PicGen Glassmorphism UI Redesign

**日期：** 2026-07-16
**状态：** 已确认
**范围：** 纯视觉升级，不动布局/功能/API

---

## 设计系统

| Token | 值 |
|-------|-----|
| 背景渐变 | `linear-gradient(135deg, #667eea 0%, #764ba2 100%)` |
| 卡片 | `bg-white/10 backdrop-blur-xl border-white/20 rounded-2xl` |
| 按钮主色 | `bg-gradient-to-r from-purple-500 to-blue-500 hover:shadow-lg hover:shadow-purple-500/30` |
| 文字主 | `text-white` |
| 文字辅 | `text-white/70` |
| Navbar | `bg-black/10 backdrop-blur-2xl border-white/10` |

## 改动面（5个Agent并行）

- Agent 1: `tailwind.config.ts` + `globals.css`（设计tokens+全局类）
- Agent 2: `layout.tsx` + `page.tsx` + `Navbar.tsx`（壳+首页+导航）
- Agent 3: 工作台+登录注册（workspace/login/register页面+子组件）
- Agent 4: 生成结果+历史+img2img+reverse-prompt页面
- Agent 5: 管理后台+套餐+移动底栏+骨架屏+Toast
