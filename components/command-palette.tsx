"use client";

import { useMemo, useRef, useState } from "react";
import { Command } from "cmdk";
import { ArrowUpRight, Search } from "lucide-react";
import { sites } from "@/data/sites";
import { searchSites, toWebUrl } from "@/lib/site-utils";
import type { Site } from "@/lib/types";

const engines = {
  site: { label: "站内", placeholder: "搜索网址、工具或标签" },
  google: { label: "Google", placeholder: "使用 Google 搜索", url: "https://www.google.com/search?q=" },
  baidu: { label: "百度", placeholder: "使用百度搜索", url: "https://www.baidu.com/s?wd=" },
  bing: { label: "Bing", placeholder: "使用 Bing 搜索", url: "https://www.bing.com/search?q=" },
  github: { label: "GitHub", placeholder: "在 GitHub 搜索", url: "https://github.com/search?q=" }
};
type EngineId = keyof typeof engines;
const engineIds: EngineId[] = ["site", "google", "baidu", "bing", "github"];
const suggested = sites.filter((site) => site.featured).slice(0, 6);

export function CommandPalette({ onOpenSite, close }: {
  onOpenSite: (site: Site) => void;
  close: () => void;
}) {
  const [engine, setEngine] = useState<EngineId>("site");
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const keyword = query.trim();
  const results = useMemo(() => keyword ? searchSites(sites, keyword) : suggested, [keyword]);
  const isSite = engine === "site";
  const directUrl = isSite && !results.some((site) => site.name.toLowerCase() === keyword.toLowerCase())
    ? toWebUrl(keyword)
    : null;

  function visit(site: Site) {
    onOpenSite(site);
    close();
  }

  function submit() {
    if (engine !== "site") {
      if (!keyword) return;
      const url = `${engines[engine].url}${encodeURIComponent(keyword)}`;
      window.open(url, "_blank", "noopener,noreferrer");
      return;
    }
    if (directUrl) {
      const known = sites.find((site) => toWebUrl(site.url) === directUrl);
      if (known) visit(known);
      else window.open(directUrl, "_blank", "noopener,noreferrer");
      return;
    }
    if (results[0]) visit(results[0]);
  }

  return (
    <>
      <div className="engine-list" role="group" aria-label="搜索方式">
        {engineIds.map((id) => (
          <button
            key={id}
            type="button"
            className="filter-chip focus-ring"
            aria-pressed={engine === id}
            onMouseDown={(event) => {
              if (document.activeElement === inputRef.current) event.preventDefault();
            }}
            onClick={() => {
              setEngine(id);
              inputRef.current?.focus({ preventScroll: true });
            }}
          >
            {engines[id].label}
          </button>
        ))}
      </div>
      <Command
        className="search-command"
        label="搜索网站"
        shouldFilter={false}
        loop
        onKeyDown={(event) => {
          if (event.key === "Enter" && !event.nativeEvent.isComposing &&
              event.target instanceof HTMLInputElement && (!isSite || directUrl)) {
            event.preventDefault();
            submit();
          }
        }}
      >
        <div className="sheet-search">
          <Search size={20} aria-hidden="true" />
          <Command.Input
            ref={inputRef}
            data-sheet-autofocus
            autoComplete="off"
            inputMode="search"
            enterKeyHint="search"
            placeholder={engines[engine].placeholder}
            value={query}
            onValueChange={setQuery}
          />
          <button
            type="button"
            className="search-submit focus-ring"
            onClick={submit}
            disabled={!keyword || (isSite && !directUrl && results.length === 0)}
            aria-label={directUrl ? "打开网址" : "搜索"}
          >
            <ArrowUpRight size={19} aria-hidden="true" />
          </button>
        </div>
        <Command.List className="command-results" label="网站搜索结果">
          {isSite && (
            <>
              {keyword && !directUrl && <Command.Empty className="sheet-empty">没有找到匹配的网站</Command.Empty>}
              {results.map((site) => (
                <Command.Item key={site.id} value={site.id} onSelect={() => visit(site)} className="command-result">
                  <span><strong>{site.name}</strong><small>{site.group}</small></span>
                  <ArrowUpRight size={16} aria-hidden="true" />
                </Command.Item>
              ))}
            </>
          )}
        </Command.List>
      </Command>
    </>
  );
}
