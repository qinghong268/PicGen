# RBAC 角色权限矩阵

**项目：** PicGen  
**角色体系：** USER / ADMIN 两层  
**认证方式：** NextAuth JWT（role 嵌入 token）  
**最后更新：** V2 优先批

---

## MVP 权限矩阵

| 操作 | USER | ADMIN | 说明 |
|------|------|-------|------|
| 注册 | | | 任何人都可注册 |
| 登录 | | | — |
| 查看 / 修改自己的资料 | | — | — |
| 在工作台生图（文生图） | （每日额度内） | | ADMIN 无额度限制 |
| 图生图（产品摆拍） | （每日额度内） | | `/workspace/img2img` |
| 图片反推提示词 | | | `/workspace/reverse-prompt` |
| 查看自己的生成记录 | | — | — |
| 查看单条生成结果 | | — | — |
| 复制提示词 | | | — |
| 切换订阅套餐 | | | `/settings/subscription` |
| 查看他人记录 | — | | API: userId == session.user.id |
| 管理提示词模板 | — | | `/admin/templates` CRUD，含软删除 |
| 查看审计日志 | — | V3 | DB 在写入，API 没暴露 |
| 修改用户角色 | — | V3 | DB 字段在，API 没暴露 |

---

## 实施方式

### API 层

```ts
// 所有需要登录的 API：强制 getServerSession(authOptions)
const session = await getServerSession(authOptions);
if (!session?.user) return 401;

// 需要 ADMIN 的操作（V2）：
if ((session.user as any).role !== "ADMIN") return 403;
```

### 前端层

```tsx
// workspace/history 页面：useSession() 判断
const { data: session, status } = useSession();
if (status === "unauthenticated") router.push("/login");
```

### middleware.ts

```ts
// 保护布局路由
const protectedPaths = ["/workspace", "/generate", "/history", "/admin", "/settings"];
```

---

## V2 已实施的权限守卫

- `src/app/api/admin/templates/route.ts` — `role !== "ADMIN"` → 403
- `src/app/api/admin/templates/[id]/route.ts` — `checkAdmin()` 函数
- `src/components/ui/Navbar.tsx` — `role === "ADMIN"` 条件渲染"模板管理"
- `src/app/admin/templates/page.tsx` — 前端双重守卫（非 ADMIN 重定向 /workspace）
// 未登录 → 重定向到 /login?callbackUrl=xxx
// 已登录 + 在登录页 → 重定向到 /workspace
```

---

## V2 扩展方向

| 新增内容 | 说明 |
|----------|------|
| 多角色（EDITOR / VIEWER） | 团队协作——编辑者生图，观察者只看 |
| 租户隔离 | `User.tenantId` → 企业客户隔离 |
| 操作级权限 | 变更 role 必须有 `AUDIT` 权限 |
| API Key 鉴权 | V2 LiteLLM 接入时用 API Key 替代 JWT session |

---

## 当前实现证明

- `src/lib/auth.ts` — `callbacks.jwt` 将 `role` 写入 token
- `src/middleware.ts` — 路由保护白名单
- `src/app/api/generate/route.ts` — 生图前校验 session
- `src/app/api/records/route.ts` — 只返回 `userId` 匹配的记录
