"use client";

import { useState } from "react";
import type { MouseEvent, ReactNode } from "react";
import { ArrowUpRight, ChevronDown, Globe2, Heart, Star } from "lucide-react";
import clsx from "clsx";
import { siteIconPositions, siteIconColumns, siteIconRows, transparentSiteIconIds } from "@/data/site-icons";
import { accessTone, groupByCategory } from "@/lib/site-utils";
import type { AccessStatus, Site, SiteCategory } from "@/lib/types";

type SiteVisit = (site: Site) => void;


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

export type DirectoryCategory = "精选" | "全部" | SiteCategory;

export function SiteIcon({ site }: { site: Site }) {
  const transparentIndex = transparentSiteIconIds.indexOf(site.id);
  if (transparentIndex >= 0) {
    const columns = transparentSiteIconIds.length;
    return <span className="directory-icon directory-icon-brand" data-site-icon={site.id} aria-hidden="true" style={{
      backgroundImage: 'url("/site-icons-transparent.webp")',
      backgroundPosition: `${transparentIndex / (columns - 1) * 100}% 0%`,
      backgroundSize: `${columns * 100}% 100%`
    }} />;
  }
  const position = siteIconPositions[site.id];
  if (position !== undefined) {
    const x = (position % siteIconColumns) / (siteIconColumns - 1) * 100;
    const y = Math.floor(position / siteIconColumns) / Math.max(1, siteIconRows - 1) * 100;
    return <span className="directory-icon directory-icon-brand" data-site-icon={site.id} aria-hidden="true"
      style={{ backgroundPosition: `${x}% ${y}%`, backgroundSize: `${siteIconColumns * 100}% ${siteIconRows * 100}%` }} />;
  }
  const initial = site.name.match(/^[a-z0-9]{1,2}/i)?.[0].toUpperCase() ?? Array.from(site.name)[0];
  const hue = Array.from(site.id).reduce((sum, letter) => (sum * 33 + letter.charCodeAt(0)) % 360, 0);
  return <span className="directory-icon directory-icon-letter" aria-hidden="true"
    style={{ backgroundColor: `hsl(${hue} 70% 92%)`, color: `hsl(${hue} 64% 26%)` }}>{initial}</span>;
}

export function Directory({ sites, orderedCategories, category, onCategoryChange, access, onAccessChange, availabilityToggle, favorites, quick, onFavorite, onQuick, onVisit }: {
  category: DirectoryCategory;
  onCategoryChange: (category: DirectoryCategory) => void;
  sites: Site[];
  orderedCategories: string[];
  access: AccessStatus | "";
  onAccessChange: (access: AccessStatus | "") => void;
  availabilityToggle: ReactNode;
  favorites: string[];
  quick: string[];
  onFavorite: SiteVisit;
  onQuick: SiteVisit;
  onVisit: SiteVisit;
}) {
  const categories = groupByCategory(sites, orderedCategories);
  const categoryOptions = ["精选", "全部", ...orderedCategories];
  return (
    <section id="directory" className="inline-directory" aria-label="网站目录">
      <nav className="directory-categories" aria-label="网站分类">
        {categoryOptions.map((option) => (
          <button key={option} type="button" className="directory-category focus-ring" aria-pressed={category === option} onClick={() => onCategoryChange(option)}>
            {option}
          </button>
        ))}
      </nav>
      <DirectoryResults key={category} {...{ sites, categories, category, access, onAccessChange, availabilityToggle, favorites, quick, onFavorite, onQuick, onVisit }} />
    </section>
  );
}

function DirectoryResults({ sites, categories, category, access, onAccessChange, availabilityToggle, favorites, quick, onFavorite, onQuick, onVisit }: {
  sites: Site[];
  categories: ReturnType<typeof groupByCategory>;
  category: DirectoryCategory;
  access: AccessStatus | "";
  onAccessChange: (access: AccessStatus | "") => void;
  availabilityToggle: ReactNode;
  favorites: string[];
  quick: string[];
  onFavorite: SiteVisit;
  onQuick: SiteVisit;
  onVisit: SiteVisit;
}) {
  const [subgroup, setSubgroup] = useState("");
  const selectedCategory = categories.find((group) => group.category === category);
  const featuredSites = sites.filter((site) => site.featured ?? site.niche).slice(0, 12);
  const categorySites = category === "精选" ? featuredSites : category === "全部" ? sites : selectedCategory?.sites ?? [];
  const subgroups = Array.from(new Set(categorySites.map((site) => site.group)));
  const results = categorySites.filter(
    (site) => (!subgroup || site.group === subgroup) && (!access || site.access === access)
  );

  return (
    <>
      <div className="directory-filters">
        {availabilityToggle}
        <label className="directory-select">
          <span className="sr-only">访问条件</span>
          <select value={access} className="focus-ring" onChange={(event) => onAccessChange(event.target.value as AccessStatus | "")}>
            <option value="">全部访问条件</option>
            {Object.keys(accessTone).map((status) => <option key={status}>{status}</option>)}
          </select>
          <ChevronDown size={15} aria-hidden="true" />
        </label>
        {selectedCategory && subgroups.length > 1 && (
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
        <ul className="directory-grid">
          {results.map((site) => {
            const favorite = favorites.includes(site.id);
            const saved = quick.includes(site.id);
            const quickFull = !saved && quick.length >= 10;
            const favoriteLabel = favorite ? "取消收藏" : "收藏";
            const quickLabel = saved ? "移出快捷入口" : quickFull ? "快捷入口已满" : "加入快捷入口";
            return (
              <li className="directory-card" key={site.id}>
                <a className="directory-card-link focus-ring" href={site.url} target="_blank" rel="noopener noreferrer"
                  title={[site.description, site.reason, site.studentFit].filter(Boolean).join(" · ") + "\n" + site.url}
                  onClick={() => onVisit(site)}
                  onAuxClick={(event) => handleMiddleClick(event, site, onVisit)}
                >
                  <ArrowUpRight className="directory-arrow" size={14} aria-hidden="true" />
                  <SiteIcon site={site} />
                  <span className="directory-name">{site.name}</span>
                  <span className={clsx("directory-access", accessTone[site.access])} data-access={site.access}>{site.access}</span>
                </a>
                <div className="card-actions">
                  <button type="button" className="card-action focus-ring" aria-label={`${favoriteLabel} ${site.name}`} title={favoriteLabel} aria-pressed={favorite} onClick={() => onFavorite(site)}>
                    <Heart size={16} fill={favorite ? "currentColor" : "none"} aria-hidden="true" />
                  </button>
                  <button type="button" className="card-action focus-ring" aria-label={`${quickLabel} ${site.name}`} title={quickLabel} aria-pressed={saved} disabled={quickFull} onClick={() => onQuick(site)}>
                    <Star size={16} fill={saved ? "currentColor" : "none"} aria-hidden="true" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      ) : <p className="sheet-empty">没有符合筛选条件的网站</p>}
    </>
  );
}
