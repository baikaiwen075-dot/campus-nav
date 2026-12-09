"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent } from "react";
import {
  ArrowDownRight, ArrowUpRight, ChevronDown, Compass, Moon, Plus, Search, SlidersHorizontal, Sun, X
} from "lucide-react";
import { CommandPalette } from "@/components/command-palette";
import { categoryIcons, QuickPanel, SiteCard } from "@/components/site-directory";
import { sites } from "@/data/sites";
import { accessTone, searchSites, toWebUrl } from "@/lib/site-utils";
import type { AccessStatus, Site, SiteCategory } from "@/lib/types";
import { recordBookmarkLinkClick, useBookmarkLinkEmotions } from "@/lib/use-bookmark-link-emotions";

type DirectoryView = SiteCategory | "精选推荐" | "全部网站";

const searchEngines = {
  site: { label: "站内", placeholder: "搜索网址、工具或标签" },
  google: { label: "Google", placeholder: "使用 Google 搜索", url: "https://www.google.com/search?q=" },
  baidu: { label: "百度", placeholder: "使用百度搜索", url: "https://www.baidu.com/s?wd=" },
  bing: { label: "Bing", placeholder: "使用 Bing 搜索", url: "https://www.bing.com/search?q=" },
  github: { label: "GitHub", placeholder: "在 GitHub 搜索项目或代码", url: "https://github.com/search?q=" }
};
type SearchEngineId = keyof typeof searchEngines;

const storageKeys = {
  favorites: "campus-nav:favorites",
  recent: "campus-nav:recent",
  quick: "campus-nav:quick",
  theme: "campus-nav:theme"
};

const defaultQuick = ["chatgpt", "kimi", "icourse", "github", "ilovepdf", "today-hot"];
const bookmarkHrefs = sites.map((site) => site.url);
const recommendedSites = sites.filter((site) => site.featured || site.niche).slice(0, 12);
const sitesById = new Map(sites.map((site) => [site.id, site]));
const sitesByCategory = new Map<SiteCategory, Site[]>();
for (const site of sites) {
  const categorySites = sitesByCategory.get(site.category) ?? [];
  categorySites.push(site);
  sitesByCategory.set(site.category, categorySites);
}

const directoryViews = [
  { name: "精选推荐", count: recommendedSites.length },
  { name: "全部网站", count: sites.length },
  ...Array.from(sitesByCategory, ([name, items]) => ({ name, count: items.length }))
] satisfies Array<{ name: DirectoryView; count: number }>;

function readStorage(key: string) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Keep the current session usable when the browser blocks storage.
  }
}

function readList(key: string, fallback: string[]) {
  try {
    const raw = readStorage(key);
    const value: unknown = raw === null ? fallback : JSON.parse(raw);
    return Array.isArray(value) ? value.filter((id) => typeof id === "string") : fallback;
  } catch {
    return fallback;
  }
}

function resolveSites(ids: string[]) {
  return ids.flatMap((id) => {
    const site = sitesById.get(id);
    return site ? [site] : [];
  });
}

export default function HomePage() {
  const [query, setQuery] = useState("");
  const [engineId, setEngineId] = useState<SearchEngineId>("site");
  const [view, setView] = useState<DirectoryView>("精选推荐");
  const [subgroup, setSubgroup] = useState("");
  const [access, setAccess] = useState<AccessStatus | "">("");
  const [favorites, setFavorites] = useState<string[]>([]);
  const [recent, setRecent] = useState<string[]>([]);
  const [quick, setQuick] = useState<string[]>(defaultQuick);
  const [dark, setDark] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const resultsRef = useRef<HTMLHeadingElement>(null);

  useBookmarkLinkEmotions(bookmarkHrefs);

  useEffect(() => {
    setFavorites(readList(storageKeys.favorites, []));
    setRecent(readList(storageKeys.recent, []));
    setQuick(readList(storageKeys.quick, defaultQuick));

    const savedTheme = readStorage(storageKeys.theme);
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const useDark = savedTheme ? savedTheme === "dark" : prefersDark;
    document.documentElement.classList.toggle("dark", useDark);
    setDark(useDark);
  }, []);

  const isSiteSearch = engineId === "site" && query.trim().length > 0;
  const activeView = isSiteSearch && view === "精选推荐" ? "全部网站" : view;
  const categorySites = useMemo(() => {
    if (activeView === "精选推荐") return recommendedSites;
    if (activeView === "全部网站") return sites;
    return sitesByCategory.get(activeView) ?? [];
  }, [activeView]);
  const subgroups = useMemo(
    () => Array.from(new Set(categorySites.map((site) => site.group))),
    [categorySites]
  );

  const filteredSites = useMemo(() => {
    const matchingFilters = categorySites.filter(
      (site) => (!subgroup || site.group === subgroup) && (!access || site.access === access)
    );
    return isSiteSearch ? searchSites(matchingFilters, query) : matchingFilters;
  }, [categorySites, subgroup, access, isSiteSearch, query]);

  const title = isSiteSearch ? "站内搜索结果" : activeView;

  function selectView(next: DirectoryView) {
    setView(next);
    setSubgroup("");
    if (next === "精选推荐") {
      setQuery("");
      setAccess("");
    }
  }

  function resetFilters() {
    setQuery("");
    setView("全部网站");
    setSubgroup("");
    setAccess("");
  }

  function rememberVisit(site: Site) {
    recordBookmarkLinkClick(site.url);
    const next = [site.id, ...recent.filter((id) => id !== site.id)].slice(0, 8);
    setRecent(next);
    writeStorage(storageKeys.recent, JSON.stringify(next));
  }

  function openSite(site: Site) {
    rememberVisit(site);
    window.open(site.url, "_blank", "noopener,noreferrer");
  }

  function toggleFavorite(site: Site) {
    const next = favorites.includes(site.id)
      ? favorites.filter((id) => id !== site.id)
      : [site.id, ...favorites].slice(0, 60);
    setFavorites(next);
    writeStorage(storageKeys.favorites, JSON.stringify(next));
  }

  function toggleQuick(site: Site) {
    const next = quick.includes(site.id)
      ? quick.filter((id) => id !== site.id)
      : [...quick, site.id].slice(0, 10);
    setQuick(next);
    writeStorage(storageKeys.quick, JSON.stringify(next));
  }

  function toggleTheme() {
    const next = !dark;
    document.documentElement.classList.toggle("dark", next);
    setDark(next);
    writeStorage(storageKeys.theme, next ? "dark" : "light");
  }

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const keyword = query.trim();
    if (!keyword) return;

    if (engineId !== "site") {
      window.open(`${searchEngines[engineId].url}${encodeURIComponent(keyword)}`, "_blank", "noopener,noreferrer");
      return;
    }

    const exact = filteredSites.find((site) => site.name.toLowerCase() === keyword.toLowerCase());
    if (exact) {
      openSite(exact);
      return;
    }

    const url = toWebUrl(keyword);
    if (url) {
      const known = sites.find((site) => toWebUrl(site.url) === url);
      if (known) openSite(known);
      else window.open(url, "_blank", "noopener,noreferrer");
      return;
    }

    resultsRef.current?.focus({ preventScroll: true });
    resultsRef.current?.scrollIntoView({ block: "start" });
  }

  return (
    <>
      <header className="nav-header">
        <div className="nav-shell flex min-h-16 items-center justify-between gap-2">
          <a className="focus-ring flex items-center gap-2.5 rounded-lg" href="#top" onClick={() => selectView("精选推荐")}>
            <span className="brand-mark"><Compass size={21} aria-hidden="true" /></span>
            <span className="text-lg font-bold tracking-tight">CampusNav</span>
          </a>
          <div className="flex items-center gap-1.5 sm:gap-2">
            <a className="header-action header-directory focus-ring" href="#directory" onClick={resetFilters}>
              网站目录
            </a>
            <CommandPalette onOpenSite={openSite} />
            <button
              type="button"
              className="header-action focus-ring"
              onClick={toggleTheme}
              aria-label={dark ? "切换浅色模式" : "切换深色模式"}
              title={dark ? "切换浅色模式" : "切换深色模式"}
            >
              {dark ? <Sun size={17} /> : <Moon size={17} />}
            </button>
            <a className="header-action submit-link focus-ring" href="https://wj.qq.com/s2/26537466/a29d/" target="_blank" rel="noopener noreferrer" aria-label="投稿网站">
              <Plus size={17} aria-hidden="true" />
              <span className="hidden sm:inline">投稿</span>
            </a>
          </div>
        </div>
      </header>

      <main className="nav-shell scroll-mt-24 pb-14" id="top">
        <section className="nav-hero" aria-labelledby="page-title">
          <div className="min-w-0">
            <h1 id="page-title" className="text-3xl font-bold leading-tight tracking-tight sm:text-[2.5rem] sm:leading-tight">大学生效率导航</h1>
            <p className="mt-2 text-sm text-[var(--muted)] sm:text-base">查学习资料、找 AI 工具和开发资源。</p>

            <form className="mt-5" role="search" onSubmit={handleSearch}>
              <div className="mb-2 flex flex-wrap gap-1 sm:gap-1.5" aria-label="搜索方式" role="group">
                {(Object.entries(searchEngines) as Array<[SearchEngineId, (typeof searchEngines)[SearchEngineId]]>).map(([id, engine]) => (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={engineId === id}
                    className="engine-button focus-ring"
                    onClick={() => {
                      setEngineId(id);
                      inputRef.current?.focus({ preventScroll: true });
                    }}
                  >
                    {engine.label}
                  </button>
                ))}
              </div>
              <div className="search-field">
                <Search size={20} className="ml-2.5 shrink-0 text-[var(--muted)] sm:ml-3" aria-hidden="true" />
                <input
                  ref={inputRef}
                  className="h-11 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-[var(--muted)] sm:h-12"
                  type="search"
                  inputMode="search"
                  autoComplete="off"
                  value={query}
                  aria-label={searchEngines[engineId].placeholder}
                  placeholder={searchEngines[engineId].placeholder}
                  onChange={(event) => setQuery(event.target.value)}
                />
                {query && (
                  <button type="button" className="focus-ring grid h-9 w-9 shrink-0 place-items-center rounded-lg text-[var(--muted)] hover:bg-[var(--soft)]" aria-label="清空搜索" onClick={() => {
                    setQuery("");
                    inputRef.current?.focus({ preventScroll: true });
                  }}>
                    <X size={17} />
                  </button>
                )}
                <button className="search-submit focus-ring" type="submit">搜索</button>
              </div>
            </form>
          </div>
          <a className="hero-directory focus-ring" href="#directory" onClick={resetFilters}>
            浏览网站目录
            <ArrowDownRight size={18} aria-hidden="true" />
          </a>
        </section>

        {!isSiteSearch && (
          <QuickPanel
            quickSites={resolveSites(quick)}
            favoriteSites={resolveSites(favorites)}
            recentSites={resolveSites(recent)}
            onVisit={rememberVisit}
          />
        )}

        <section id="directory" className="directory-layout" aria-labelledby="directory-title">
          <nav className="category-menu" aria-label="网站分类">
            <p className="mb-2 px-3 pt-1 text-xs font-semibold text-zinc-600 dark:text-zinc-400">网站目录</p>
            {directoryViews.map(({ name, count }) => {
              const Icon = categoryIcons[name];
              return (
                <button key={name} type="button" className="category-button focus-ring" aria-pressed={activeView === name} onClick={() => selectView(name)}>
                  <Icon size={16} aria-hidden="true" />
                  <span>{name}</span>
                  <span className="category-count">{count}</span>
                </button>
              );
            })}
          </nav>

          <div className="min-w-0">
            <div className="directory-heading">
              <div>
                <h2 id="directory-title" ref={resultsRef} tabIndex={-1} className="scroll-mt-24 rounded text-2xl font-bold tracking-tight outline-none sm:text-[1.75rem]">{title}</h2>
                <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400" role="status">
                  {isSiteSearch && `${activeView} · `}{filteredSites.length} 个网站
                </p>
              </div>
              <div className="directory-filters">
                <label className="directory-select md:hidden">
                  <span className="sr-only">网站分类</span>
                  <select className="focus-ring" value={activeView} onChange={(event) => selectView(event.target.value as DirectoryView)}>
                    {directoryViews.map(({ name }) => <option key={name}>{name}</option>)}
                  </select>
                  <ChevronDown size={14} aria-hidden="true" />
                </label>
                <label className="directory-select has-icon">
                  <SlidersHorizontal size={15} className="select-icon" aria-hidden="true" />
                  <span className="sr-only">访问条件</span>
                  <select className="focus-ring" value={access} onChange={(event) => setAccess(event.target.value as AccessStatus | "")}>
                    <option value="">全部访问条件</option>
                    {Object.keys(accessTone).map((status) => <option key={status}>{status}</option>)}
                  </select>
                  <ChevronDown size={14} aria-hidden="true" />
                </label>
              </div>
            </div>

            {activeView !== "精选推荐" && activeView !== "全部网站" && subgroups.length > 1 && (
              <div className="subgroup-filters" role="group" aria-label="子分类">
                {["", ...subgroups].map((group) => (
                  <button
                    key={group}
                    className="subgroup-button focus-ring"
                    aria-pressed={group === subgroup}
                    type="button"
                    onClick={() => setSubgroup(group)}
                  >
                    {group || "全部"}
                  </button>
                ))}
              </div>
            )}

            {filteredSites.length ? (
              <div className="site-grid">
                {filteredSites.map((site) => (
                  <SiteCard
                    key={site.id}
                    site={site}
                    favorite={favorites.includes(site.id)}
                    quick={quick.includes(site.id)}
                    quickFull={quick.length >= 10 && !quick.includes(site.id)}
                    onVisit={rememberVisit}
                    onFavorite={toggleFavorite}
                    onQuick={toggleQuick}
                    showReason={activeView === "精选推荐" || activeView === "小众神器"}
                  />
                ))}
              </div>
            ) : (
              <div className="nav-panel px-5 py-12 text-center">
                <Search size={24} className="mx-auto mb-3 text-zinc-400" aria-hidden="true" />
                <p className="font-semibold">没有找到匹配的网站</p>
                <button className="empty-reset focus-ring mt-4 rounded-lg px-3 py-1.5 text-sm font-semibold" type="button" onClick={resetFilters}>
                  清除搜索和筛选
                </button>
              </div>
            )}
          </div>
        </section>
      </main>

      <footer className="nav-footer">
        <div className="nav-shell flex flex-wrap items-center justify-between gap-3 py-5 text-sm text-zinc-600 dark:text-zinc-400">
          <span className="font-semibold">CampusNav</span>
          <a href="/api/sites" className="focus-ring inline-flex items-center gap-1 rounded hover:underline">站点数据 API <ArrowUpRight size={14} aria-hidden="true" /></a>
        </div>
      </footer>
    </>
  );
}
