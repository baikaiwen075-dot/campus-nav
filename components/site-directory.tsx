"use client";

import { useState } from "react";
import type { MouseEvent } from "react";
import { ArrowUpRight, ChevronDown, Globe2, Heart, Star } from "lucide-react";
import clsx from "clsx";
import { sites } from "@/data/sites";
import { accessTone, groupByCategory } from "@/lib/site-utils";
import type { AccessStatus, Site, SiteCategory } from "@/lib/types";

type SiteVisit = (site: Site) => void;

const featuredSites = sites.filter((site) => site.featured || site.niche).slice(0, 12);
const categories = groupByCategory(sites);

function handleMiddleClick(event: MouseEvent<HTMLAnchorElement>, site: Site, onVisit: SiteVisit) {
  if (event.button === 1) onVisit(site);
}

function SiteLink({ site, onVisit }: { site: Site; onVisit: SiteVisit }) {
  return (
    <a
      className="site-link focus-ring"
      href={site.url}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => onVisit(site)}
      onAuxClick={(event) => handleMiddleClick(event, site, onVisit)}
    >
      <span>{site.name}</span><ArrowUpRight size={16} aria-hidden="true" />
    </a>
  );
}

export function SiteLinks({ sites, empty, onVisit }: { sites: Site[]; empty: string; onVisit: SiteVisit }) {
  if (!sites.length) return <p className="sheet-empty">{empty}</p>;
  return (
    <ul className="personal-list">
      {sites.map((site) => (
        <li key={site.id}>
          <Globe2 size={18} aria-hidden="true" />
          <SiteLink site={site} onVisit={onVisit} />
        </li>
      ))}
    </ul>
  );
}

export function Directory({ scope, localOnly, favorites, quick, onFavorite, onQuick, onVisit }: {
  scope: "精选" | "全部";
  localOnly: boolean;
  favorites: string[];
  quick: string[];
  onFavorite: SiteVisit;
  onQuick: SiteVisit;
  onVisit: SiteVisit;
}) {
  const [category, setCategory] = useState<SiteCategory | "">("");
  const [subgroup, setSubgroup] = useState("");
  const [access, setAccess] = useState<AccessStatus | "">(localOnly ? "国内可用" : "");
  const selectedCategory = categories.find((group) => group.category === category);
  const categorySites = selectedCategory?.sites ?? (scope === "精选" ? featuredSites : sites);
  const subgroups = Array.from(new Set(categorySites.map((site) => site.group)));
  const results = categorySites.filter(
    (site) => (!subgroup || site.group === subgroup) && (!access || site.access === access)
  );

  return (
    <>
      <div className="directory-filters">
        <label className="directory-select">
          <span className="sr-only">网站分类</span>
          <select value={category} className="focus-ring" onChange={(event) => {
            setCategory(event.target.value as SiteCategory | "");
            setSubgroup("");
          }}>
            <option value="">{scope === "精选" ? "精选推荐" : "全部网站"}</option>
            {categories.map((group) => <option key={group.category}>{group.category}</option>)}
          </select>
          <ChevronDown size={15} aria-hidden="true" />
        </label>
        <label className="directory-select">
          <span className="sr-only">访问条件</span>
          <select value={access} className="focus-ring" onChange={(event) => setAccess(event.target.value as AccessStatus | "")}>
            <option value="">全部访问条件</option>
            {Object.keys(accessTone).map((status) => <option key={status}>{status}</option>)}
          </select>
          <ChevronDown size={15} aria-hidden="true" />
        </label>
        {category && subgroups.length > 1 && (
          <label className="directory-select">
            <span className="sr-only">子分类</span>
            <select value={subgroup} className="focus-ring" onChange={(event) => setSubgroup(event.target.value)}>
              <option value="">全部子分类</option>
              {subgroups.map((group) => <option key={group}>{group}</option>)}
            </select>
            <ChevronDown size={15} aria-hidden="true" />
          </label>
        )}
      </div>

      <p className="result-count" role="status">{results.length} 个网站</p>
      {results.length ? (
        <div className="directory-grid">
          {results.map((site) => {
            const favorite = favorites.includes(site.id);
            const saved = quick.includes(site.id);
            const quickFull = !saved && quick.length >= 10;
            const favoriteLabel = favorite ? "取消收藏" : "收藏";
            const quickLabel = saved ? "移出快捷入口" : quickFull ? "快捷入口已满" : "加入快捷入口";
            return (
              <article className="directory-card" key={site.id}>
                <div className="site-heading">
                  <h3><SiteLink site={site} onVisit={onVisit} /></h3>
                  <div className="card-actions">
                    <button type="button" className="card-action focus-ring" aria-label={`${favoriteLabel} ${site.name}`} title={favoriteLabel} aria-pressed={favorite} onClick={() => onFavorite(site)}>
                      <Heart size={18} fill={favorite ? "currentColor" : "none"} aria-hidden="true" />
                    </button>
                    <button type="button" className="card-action focus-ring" aria-label={`${quickLabel} ${site.name}`} title={quickLabel} aria-pressed={saved} disabled={quickFull} onClick={() => onQuick(site)}>
                      <Star size={18} fill={saved ? "currentColor" : "none"} aria-hidden="true" />
                    </button>
                  </div>
                </div>
                <p className="site-description">{site.description}</p>
                {site.reason && (scope === "精选" || category === "小众神器") && <p className="site-description">{site.reason}</p>}
                <div className="site-tags">
                  <span className={clsx("access-tag", accessTone[site.access])}>{site.access}</span>
                  <span>{site.region}</span>
                  <span>{site.group}</span>
                  {site.tags.slice(0, 3).map((tag) => <span key={tag}>{tag}</span>)}
                </div>
                <p className="site-fit">{site.studentFit}</p>
              </article>
            );
          })}
        </div>
      ) : <p className="sheet-empty">没有符合筛选条件的网站</p>}
    </>
  );
}
