import { z } from "zod";
import { sites as seedSites } from "@/data/sites";
import { categoryOrder } from "@/lib/site-utils";

const text = (max: number) => z.string().trim().min(1, "必填").max(max);
const website = z.string().trim().max(2048).refine((value) => {
  if (!/^https?:\/\//i.test(value) || /[\s\\]/.test(value)) return false;
  try {
    const parsed = new URL(value);
    return Boolean(parsed.hostname && !parsed.username && !parsed.password);
  } catch {
    return false;
  }
}, "请输入完整的 http:// 或 https:// 网址，不能包含账号密码");

export const catalogSiteSchema = z.object({
  id: z.string().trim().min(1).max(96).regex(/^[a-z0-9][a-z0-9-]*$/i),
  name: text(100), url: website, category: text(36), group: text(60),
  tags: z.array(text(36)).max(16),
  region: z.enum(["国内", "国外"]),
  access: z.enum(["国内可用", "需要代理", "部分可用", "仅本人登录"]),
  description: text(500), studentFit: z.string().trim().max(360),
  reason: z.string().trim().max(500).optional(),
  featured: z.boolean().optional(), niche: z.boolean().optional(), hidden: z.boolean().optional(),
});

export const catalogDraftSchema = z.object({
  categories: z.array(text(36)).min(1).max(32),
  sites: z.array(catalogSiteSchema).max(250),
}).superRefine((draft, ctx) => {
  const cats = new Set(draft.categories);
  if (cats.size !== draft.categories.length || cats.has("精选") || cats.has("全部")) {
    ctx.addIssue({ code: "custom", path: ["categories"], message: "分类不能重名，也不能使用「精选」或「全部」" });
  }
  const ids = new Set<string>();
  draft.sites.forEach((site, index) => {
    if (ids.has(site.id)) ctx.addIssue({ code: "custom", path: ["sites", index, "id"], message: "网址 ID 重复" });
    ids.add(site.id);
    if (!cats.has(site.category)) ctx.addIssue({ code: "custom", path: ["sites", index, "category"], message: "请选择已有分类" });
  });
});

export type CatalogDraft = z.infer<typeof catalogDraftSchema>;

export function makeInitialDraft(): CatalogDraft {
  return { categories: [...categoryOrder], sites: seedSites.map((site) => ({ ...site, tags: [...site.tags] })) };
}

export function visibleCatalog(draft: CatalogDraft): CatalogDraft {
  return {
    categories: draft.categories,
    sites: draft.sites.filter((site) => !site.hidden).map((site) => {
      const publicSite = { ...site };
      delete publicSite.hidden;
      return publicSite;
    }),
  };
}
