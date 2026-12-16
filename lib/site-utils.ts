import type { Site, SiteCategory } from "@/lib/types";

export const categoryOrder: SiteCategory[] = [
  "学习资源",
  "AI工具",
  "视频娱乐",
  "极客基建与社区",
  "常用邮箱",
  "学习与效率",
  "实用工具",
  "开发者专区",
  "设计资源",
  "娱乐信息",
  "外网精选",
  "小众神器"
];

export const accessTone = {
  国内可用: "bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-400/10 dark:text-emerald-200 dark:ring-emerald-400/20",
  需要代理: "bg-amber-50 text-amber-700 ring-amber-200 dark:bg-amber-400/10 dark:text-amber-200 dark:ring-amber-400/20",
  部分可用: "bg-sky-50 text-sky-700 ring-sky-200 dark:bg-sky-400/10 dark:text-sky-200 dark:ring-sky-400/20",
  仅本人登录: "bg-slate-100 text-slate-700 ring-slate-200 dark:bg-slate-400/10 dark:text-slate-200 dark:ring-slate-400/20"
} satisfies Record<Site["access"], string>;

export function toWebUrl(value: string) {
  const input = value.trim();
  if (!input || /[\s\\]/.test(input)) return null;

  const hasWebScheme = /^https?:\/\//i.test(input);
  if (!hasWebScheme && !/^(?:[\p{L}\p{N}-]+\.)+[\p{L}\p{N}-]{2,}(?=[:/?#]|$)/u.test(input)) return null;

  try {
    const url = new URL(hasWebScheme ? input : `https://${input}`);
    return !url.username && !url.password ? url.href : null;
  } catch {
    return null;
  }
}

function normalizeSearch(text: string) {
  return text.normalize("NFKC").toLowerCase().trim();
}

export function searchSites(sites: Site[], query: string) {
  const keyword = normalizeSearch(query);
  if (!keyword) return sites;

  const terms = keyword.split(/\s+/);
  return sites
    .map((site) => {
      const name = normalizeSearch(site.name);
      const url = normalizeSearch(site.url);
      const details = normalizeSearch([
        site.id, site.category, site.group, site.description, site.studentFit,
        site.reason, site.access, site.region, ...site.tags
      ].join(" "));
      const matches = terms.every((term) => name.includes(term) || url.includes(term) || details.includes(term));
      if (!matches) return { site, rank: 0 };
      if (name === keyword) return { site, rank: 5 };
      if (name.startsWith(keyword)) return { site, rank: 4 };
      if (name.includes(keyword)) return { site, rank: 3 };
      if (url.includes(keyword)) return { site, rank: 2 };
      return { site, rank: 1 };
    })
    .filter(({ rank }) => rank > 0)
    .sort((left, right) => right.rank - left.rank)
    .map(({ site }) => site);
}

export function groupByCategory(sites: Site[], categories = categoryOrder) {
  return categories
    .map((category) => ({
      category,
      sites: sites.filter((site) => site.category === category)
    }))
    .filter((group) => group.sites.length > 0);
}
