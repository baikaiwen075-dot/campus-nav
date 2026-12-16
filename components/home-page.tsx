"use client";

import { useEffect, useMemo, useState } from "react";
import { ChevronDown, ChevronRight, Compass, Heart, History, Search, Star } from "lucide-react";
import { CommandPalette } from "@/components/command-palette";
import { NavSheet } from "@/components/nav-sheet";
import { Directory, SiteLinks, type DirectoryCategory } from "@/components/site-directory";
import type { AccessStatus, Site } from "@/lib/types";

type Panel = "search" | "favorites" | "recent" | "quick";

const panelTitles: Record<Panel, string> = {
  search: "搜索网站",
  favorites: "收藏",
  recent: "最近访问",
  quick: "快捷入口"
};
const storageKeys = {
  favorites: "campus-nav:favorites",
  recent: "campus-nav:recent",
  quick: "campus-nav:quick"
};
const defaultQuick = ["chatgpt", "kimi", "icourse", "github", "ilovepdf", "today-hot"];

function readList(key: string, fallback: string[]) {
  try {
    const raw = window.localStorage.getItem(key);
    const value: unknown = raw === null ? fallback : JSON.parse(raw);
    return Array.isArray(value) ? [...new Set(value.filter((id) => typeof id === "string"))] : fallback;
  } catch {
    return fallback;
  }
}

function writeList(key: string, value: string[]) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Local changes remain available for this session.
  }
}

export default function HomePage({ sites, categories, showAdmin }: { sites: Site[]; categories: string[]; showAdmin: boolean }) {
  const sitesById = useMemo(() => new Map(sites.map((site) => [site.id, site])), [sites]);
  function resolveSites(ids: string[]) {
    return ids.flatMap((id) => {
      const site = sitesById.get(id);
      return site ? [site] : [];
    });
  }
  const [panel, setPanel] = useState<Panel | null>(null);
  const [category, setCategory] = useState<DirectoryCategory>("精选");
  const [access, setAccess] = useState<AccessStatus | "">("");
  const localOnly = access === "国内可用";
  const [favorites, setFavorites] = useState<string[]>([]);
  const [recent, setRecent] = useState<string[]>([]);
  const [quick, setQuick] = useState<string[]>(defaultQuick);

  useEffect(() => {
    setFavorites(readList(storageKeys.favorites, []));
    setRecent(readList(storageKeys.recent, []));
    setQuick(readList(storageKeys.quick, defaultQuick));
    function openLinkedDirectory() {
      if (window.location.hash !== "#directory") return;
      setCategory("全部");
      document.getElementById("directory")?.scrollIntoView({ block: "start" });
    }
    openLinkedDirectory();
    window.addEventListener("hashchange", openLinkedDirectory);
    return () => window.removeEventListener("hashchange", openLinkedDirectory);
  }, []);

  useEffect(() => {
    function handleShortcut(event: KeyboardEvent) {
      if (event.repeat || event.isComposing || !(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== "b") return;
      event.preventDefault();
      const openDialog = document.querySelector<HTMLDialogElement>(".nav-sheet[open]");
      if (openDialog && panel === "search") {
        openDialog.close();
        setPanel(null);
      } else if (!openDialog) {
        setPanel("search");
      }
    }
    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, [panel]);

  function rememberVisit(site: Site) {
    const next = [site.id, ...recent.filter((id) => id !== site.id)].slice(0, 8);
    setRecent(next);
    writeList(storageKeys.recent, next);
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
    writeList(storageKeys.favorites, next);
  }

  function toggleQuick(site: Site) {
    const next = quick.includes(site.id)
      ? quick.filter((id) => id !== site.id)
      : [...quick, site.id].slice(0, 10);
    setQuick(next);
    writeList(storageKeys.quick, next);
  }

  return (
    <main className="home-shell">
      <header className="home-header">
        <h1 className="home-title"><Compass size={23} aria-hidden="true" /> CampusNav</h1>
        <nav className="home-actions" aria-label="网站操作">
          <a className="submit-link focus-ring" href="https://wj.qq.com/s2/26537466/a29d/" target="_blank" rel="noopener noreferrer">投稿</a>
          {showAdmin && <a className="submit-link focus-ring" href="/admin">管理后台</a>}
        </nav>
      </header>

      <section className="directory-toolbar" aria-label="导航操作">
        <button type="button" className="home-control search-control focus-ring" aria-haspopup="dialog" aria-keyshortcuts="Control+B Meta+B" onClick={() => setPanel("search")}>
          <Search size={19} aria-hidden="true" /> 搜索网站
        </button>
        <div className="directory-shortcuts">
          <button type="button" className="home-control favorite-control focus-ring" aria-haspopup="dialog" onClick={() => setPanel("favorites")}>
            <Heart size={18} aria-hidden="true" /> 收藏
          </button>
          <button type="button" className="home-control recent-control focus-ring" aria-haspopup="dialog" onClick={() => setPanel("recent")}>
            <History size={18} aria-hidden="true" /> 最近访问
            <ChevronRight size={15} aria-hidden="true" />
          </button>
          <button type="button" className="home-control menu-control focus-ring" aria-haspopup="dialog" onClick={() => setPanel("quick")}>
            <Star size={18} aria-hidden="true" /> 快捷入口
            <ChevronDown size={15} aria-hidden="true" />
          </button>
        </div>
      </section>

      <Directory
        sites={sites} orderedCategories={categories}
        category={category} onCategoryChange={setCategory}
        access={access} onAccessChange={setAccess}
        availabilityToggle={(
          <button type="button" role="switch" aria-checked={localOnly} className="home-control availability-control focus-ring" onClick={() => setAccess(localOnly ? "" : "国内可用")}>
            <span className="switch-track" aria-hidden="true"><span /></span>
            国内可用
          </button>
        )}
        favorites={favorites} quick={quick} onFavorite={toggleFavorite} onQuick={toggleQuick} onVisit={rememberVisit}
      />

      {panel && (
        <NavSheet key={panel} title={panelTitles[panel]} search={panel === "search"} onClose={() => setPanel(null)}>
          {(close) => {
            switch (panel) {
              case "search":
                return <CommandPalette sites={sites} onOpenSite={openSite} close={close} />;
              case "favorites":
                return <SiteLinks sites={resolveSites(favorites)} empty="还没有收藏的网站" onVisit={rememberVisit} />;
              case "recent":
                return <SiteLinks sites={resolveSites(recent)} empty="还没有访问记录" onVisit={rememberVisit} />;
              case "quick":
                return <SiteLinks sites={resolveSites(quick)} empty="还没有添加快捷入口" onVisit={rememberVisit} />;
            }
          }}
        </NavSheet>
      )}
    </main>
  );
}
