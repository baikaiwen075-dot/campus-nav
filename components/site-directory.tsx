import type { MouseEvent } from "react";
import {
  ArrowUpRight, BookOpen, Brain, Code2, Compass, FileText, Globe2, Heart,
  History, LayoutGrid, Mail, Palette, Sparkles, Star, Tv
} from "lucide-react";
import clsx from "clsx";
import { accessTone } from "@/lib/site-utils";
import type { Site } from "@/lib/types";

export const categoryIcons = {
  精选推荐: Sparkles,
  全部网站: LayoutGrid,
  学习资源: BookOpen,
  AI工具: Brain,
  视频娱乐: Tv,
  极客基建与社区: Globe2,
  常用邮箱: Mail,
  学习与效率: BookOpen,
  实用工具: FileText,
  开发者专区: Code2,
  设计资源: Palette,
  娱乐信息: Tv,
  外网精选: Globe2,
  小众神器: Sparkles
};

type SiteVisit = (site: Site) => void;

function handleMiddleClick(event: MouseEvent<HTMLAnchorElement>, site: Site, onVisit: SiteVisit) {
  if (event.button === 1) onVisit(site);
}

export function QuickPanel({
  quickSites,
  favoriteSites,
  recentSites,
  onVisit
}: {
  quickSites: Site[];
  favoriteSites: Site[];
  recentSites: Site[];
  onVisit: SiteVisit;
}) {
  return (
    <div className="personal-grid">
      <section className="nav-panel p-4 sm:p-5" aria-labelledby="quick-title">
        <h2 id="quick-title" className="panel-title"><Star size={17} aria-hidden="true" /> 常用快捷入口</h2>
        {quickSites.length ? (
          <div className="quick-grid">
            {quickSites.map((site) => {
              const Icon = categoryIcons[site.category];
              return (
                <a key={site.id} href={site.url} target="_blank" rel="noopener noreferrer" data-link-href={site.url} onClick={() => onVisit(site)} onAuxClick={(event) => handleMiddleClick(event, site, onVisit)} className="quick-link focus-ring">
                  <Icon size={15} aria-hidden="true" />
                  <span className="truncate">{site.name}</span>
                  <ArrowUpRight size={13} className="ml-auto shrink-0 opacity-50" aria-hidden="true" />
                </a>
              );
            })}
          </div>
        ) : <p className="mt-3 text-sm text-zinc-600 dark:text-zinc-400">点击网站卡片上的星标，把它加入这里。</p>}
      </section>

      <div className="nav-panel personal-links p-4 sm:p-5">
        <VisitList title="收藏" icon={Heart} sites={favoriteSites} empty="点击网站卡片上的爱心来收藏。" onVisit={onVisit} />
        <VisitList title="最近访问" icon={History} sites={recentSites} empty="暂无访问记录。" onVisit={onVisit} />
      </div>
    </div>
  );
}

function VisitList({ title, icon: Icon, sites, empty, onVisit }: {
  title: string;
  icon: typeof Compass;
  sites: Site[];
  empty: string;
  onVisit: SiteVisit;
}) {
  return (
    <section>
      <h2 className="panel-title"><Icon size={16} aria-hidden="true" /> {title}</h2>
      {sites.length ? (
        <ul className="visit-list thin-scrollbar">
          {sites.map((site) => (
            <li key={site.id}>
              <a href={site.url} target="_blank" rel="noopener noreferrer" data-link-href={site.url} onClick={() => onVisit(site)} onAuxClick={(event) => handleMiddleClick(event, site, onVisit)} className="visit-link focus-ring">{site.name}</a>
            </li>
          ))}
        </ul>
      ) : <p className="mt-1.5 text-xs text-zinc-600 dark:text-zinc-400">{empty}</p>}
    </section>
  );
}

export function SiteCard({ site, favorite, quick, quickFull, onVisit, onFavorite, onQuick, showReason }: {
  site: Site;
  favorite: boolean;
  quick: boolean;
  quickFull: boolean;
  onVisit: SiteVisit;
  onFavorite: SiteVisit;
  onQuick: SiteVisit;
  showReason: boolean;
}) {
  const Icon = categoryIcons[site.category];
  const favoriteLabel = favorite ? "取消收藏" : "收藏";
  const quickLabel = quick ? "移出快捷入口" : quickFull ? "快捷入口已满（最多 10 个）" : "加入快捷入口";

  return (
    <article className="nav-panel site-card">
      <div className="flex items-center gap-2.5">
        <span className="site-icon">
          <Icon size={19} aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="text-[0.9375rem] font-bold leading-5">
            <a href={site.url} target="_blank" rel="noopener noreferrer" data-link-href={site.url} onClick={() => onVisit(site)} onAuxClick={(event) => handleMiddleClick(event, site, onVisit)} className="site-link focus-ring rounded">
              <span>{site.name}</span>
              <ArrowUpRight size={14} aria-hidden="true" />
            </a>
          </h3>
          <p className="mt-0.5 truncate text-xs text-zinc-600 dark:text-zinc-400">{site.group}</p>
        </div>
        <div className="flex shrink-0 gap-0.5">
          <button type="button" onClick={() => onFavorite(site)} className="card-action favorite-action focus-ring" aria-label={`${favoriteLabel} ${site.name}`} title={favoriteLabel} aria-pressed={favorite}>
            <Heart size={17} className={clsx(favorite && "fill-current")} aria-hidden="true" />
          </button>
          <button type="button" onClick={() => onQuick(site)} className="card-action quick-action focus-ring" aria-label={`${quickLabel} ${site.name}`} title={quickLabel} aria-pressed={quick} disabled={quickFull}>
            <Star size={17} className={clsx(quick && "fill-current")} aria-hidden="true" />
          </button>
        </div>
      </div>
      <p className="my-3 flex-1 text-sm leading-[1.5] text-zinc-700 dark:text-zinc-200">{site.description}</p>
      {showReason && site.reason && <p className="site-reason">{site.reason}</p>}
      <div className="mt-1 flex flex-wrap items-center gap-1.5">
        <span className={clsx("rounded-full px-2 py-1 text-xs ring-1 ring-inset", accessTone[site.access])}>{site.access}</span>
        <span className="site-tag">{site.region}</span>
        {site.tags.slice(0, 3).map((tag) => <span key={tag} className="site-tag">{tag}</span>)}
      </div>
      <p className="mt-2.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">{site.studentFit}</p>
    </article>
  );
}
