# CampusNav 目录管理：从演示到上线

只想先试手感？打开 **Vercel 预览地址 + `/admin/demo`**。演示使用内置目录，改动只留在当前浏览器，模拟发布不会改动网站，无需账号或付费服务。生产站不开放此入口。开发机可在未设置 `VERCEL_ENV` 时，在 `.env.local` 加 `CAMPUS_ENABLE_DEMO=1`，重启 `npm run dev`。

**要正式使用，访问 `/admin`。** 不用自建服务器：Vercel 运行 Next.js；Supabase Auth 负责登录，Postgres 保存草稿；Vercel 私有 Blob 存放供首页和 `/api/sites` 读取的已发布目录。只部署代码不会创建数据库、开通管理权限或发布新目录。启用前确认两家平台的套餐、用量和费用，不保证长期免费。

## 1. 按环境单独配置

先在一个受信任的 Preview 分支验收，再为 Production 重复配置。两套环境使用**不同的 Supabase 项目、管理员、私有 Blob 存储和令牌**。不要把生产变量设为 All Environments；不要给不受信任的预览代码发放权限。如果只有一套资源，先用无凭据演示，不要让预览复用生产。

### Supabase：只允许指定管理员

1. 新建独立项目。保留邮箱密码登录，在 [Auth 设置](https://supabase.com/docs/guides/auth/general-configuration)关闭 **Allow new users to sign up** 和匿名登录。在 Authentication → Users 手动创建管理员，确认邮箱已验证。记录这条用户记录的 **UUID**，不是邮箱或项目 ID。
2. 在该项目的 SQL Editor 运行仓库内的 [迁移文件](../supabase/migrations/202612150001_campus_catalog.sql)。保留行级安全策略（RLS），不要给匿名用户增加权限。
3. 用下面的 SQL 授权。先把占位符换成该项目管理员的 UUID；正式项目还须把 `preview` 改成 `production`。不要把实际值写回仓库。

```sql
insert into public.campus_admins (user_id, environment)
values ('<管理员 UUID>', 'preview');
```

4. 在项目的 Connect 或 [API Keys](https://supabase.com/docs/guides/getting-started/api-keys) 取得项目 URL 和 Publishable key。应用不需要数据库密码、`service_role` 或 `sb_secret_…`。管理员的登录密码只在登录页使用。

### Vercel：连接私有存储并重新部署

为这个环境创建独立的 [Private Blob](https://vercel.com/docs/vercel-blob/private-storage)，连接到当前项目并核对自动注入令牌的范围。打开项目 Settings → [Environment Variables](https://vercel.com/docs/environment-variables)，逐项核对：

| 服务端变量 | Preview 值 | Production 值 |
| --- | --- | --- |
| `CAMPUS_CATALOG_ENV` | `preview` | `production` |
| `SUPABASE_URL` | 测试项目的 `https://项目编号.supabase.co` | 正式项目 URL |
| `SUPABASE_PUBLISHABLE_KEY` | 测试项目的 `sb_publishable_…` | 正式项目的 Publishable key |
| `CAMPUS_ADMIN_USER_ID` | 测试管理员 UUID | 正式管理员 UUID |
| `BLOB_READ_WRITE_TOKEN` | 测试私有存储令牌 | 正式私有存储令牌 |

不要添加 `NEXT_PUBLIC_` 前缀。确认 Vercel 的系统变量 `VERCEL_ENV` 已提供且与 `CAMPUS_CATALOG_ENV` 一致，不要手动伪造环境。保存后**重新部署对应环境**，不要直接沿用预览的凭据或数据。登录失败先核对环境、项目、邮箱确认状态及两处 UUID；不要通过关闭 RLS 来排错。

## 2. 保存、发布与恢复

- 站点 ID 对应访客本机的收藏、快捷入口及最近访问。改名、改网址或移动分类请编辑原条目，不要删掉再新建。编辑后核对顺序。
- **保存草稿**与**发布**是两件事。保存后重新加载后台，核对草稿；再发布，等待页面缓存刷新，分别用未登录窗口核对首页、站内搜索和 `/api/sites`。多个标签页冲突时先保留下自己的未保存改动，再刷新获取最新版本、手动合并，不要强行覆盖。
- **所有分类名称都视为公开信息**，即使分类为空。只有非隐藏的网站进入发布快照。“仅本人登录”是显示标签，不是登录保护；“隐藏”也不能撤回曾公开的内容。不要放入带令牌的链接、密码、隐私记录。真正的访问限制由目标站执行。
- Supabase 暂停时后台可能不可用，公开读取不依赖 Supabase。首次发布前或发布存储不可用时，站点可能回到仓库内置目录，因此内置网址即使后来被隐藏也可能重新出现。需要彻底移除某条内置网址时，同步处理代码里的内置数据并重新部署。

### 操作顺序

1. 在「分类管理」新增或重命名分类，使用上下箭头排序。移除分类前先移走其中的网站。
2. 点「新增网站」或「编辑」→「应用修改」。需要暂时下架时用「隐藏」，恢复时用「恢复展示」。至少保留一个可见网站。首页「精选」最多显示前 12 个可见的精选网站，可通过排序调整。
3. 点「保存草稿」，确认成功并核对内容。确认要公开时，再点「发布到首页」→「确认发布」。这会更新当前环境的快照，不需要重新构建前端。缓存以 60 秒为刷新周期，不是到点立即生效的承诺。
4. 确认后退出登录。若提示发布结果不确定，先核对首页和 API，不要误把“已保存”当成“已发布”。

### 先备份，再回滚

**发布前**保留两份带环境、日期和版本号的副本，放入私有、受控的备份位置。不要提交到公开仓库。

- **完整草稿**：在 Supabase 的 Table Editor 找到 `public.campus_catalog_drafts` 对应环境的记录，保存 `draft` 原始 JSON 和 `revision`。首次保存前没有此记录。备份包含隐藏网站，不要在公开渠道传递。
- **线上快照**：在 Vercel 私有 Blob 保存 `campus-nav/<环境>/catalog-v1.json` 的副本。该文件会被下次发布覆盖。如果只保存 `/api/sites` 返回值，得到的只有公开站点（`data`）及分类（`categories`），不能恢复隐藏条目。

**恢复内容**：少量误改优先在后台按副本改回、保存并重新发布。整份恢复时，先在隔离环境演练，确认备份可解析并与现有结构匹配。停止其他编辑，备份当前记录后，由项目所有者只替换目标环境现有记录的 `draft` 字段，**不要覆盖版本号或修改管理员**。数据库触发器会递增版本号。重新加载后台，核对分类、链接和隐藏状态，再手动发布。仅回滚 Vercel 的代码部署不会回滚数据；若重建数据库后版本号落后于 Blob，请先核对两边备份，不要删除快照强行发布。

## 3. 验收清单

下列检查只在授权的独立预览环境操作。通过演示或离线测试**不代表**真实 Supabase 登录和 Blob 发布已成功。

| 检查 | 操作与通过标准 |
| --- | --- |
| 未接通 | 未设置凭据时，首页和 API 有内置数据，`/admin` 显示未接通；预览的演示保存后刷新仍可见，模拟发布不改变公开目录。 |
| 权限 | 无痕访问不能看到草稿；未授权的测试账号无法进入；管理员可进入，退出后刷新不再有草稿。 |
| 草稿隔离 | 同时打开 A、B 两个标签页。A 加测试站点并保存、刷新，后台保留改动，公开首页和 API 没有该站。B 从旧版本保存应提示冲突，不能覆盖 A。 |
| 发布隔离 | 添加可见与隐藏的两个独立测试条目并保存、发布。待缓存刷新后，预览首页与 API 仅有可见条目；生产目录未改动。取消隐藏并重新发布，应可搜索；改名后收藏仍指向原站点。 |
| 失败与回滚 | 在未连接 Blob 的测试环境只能保存、不能发布。通过上述恢复步骤还原一份测试草稿并核对公开结果。上线后确认生产的 `/admin/demo` 返回 404。 |

### 离线自动化测试

在临时检出的项目根目录运行（Node.js 22 或 24）。额外依赖仅用于测试，不改项目依赖清单；测试不需要云端凭据。PGlite 在内存中执行实际 SQL 迁移，用最小化的模拟身份验证角色策略、版本冲突和权限，不连接 Supabase。

```sh
npm ci
npm install --no-save --package-lock=false tsx@4.23.16 @electric-sql/pglite@0.6.3
node --conditions=react-server --import tsx --test tests/admin-env.test.ts tests/admin-model.test.ts tests/admin-rls.test.mjs
npm run typecheck
npm run lint
npm run build
```
