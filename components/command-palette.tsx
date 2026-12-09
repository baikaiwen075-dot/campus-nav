"use client";

import { useEffect, useRef, useState } from "react";
import { Command } from "cmdk";
import { ArrowUpRight, Keyboard, Search, X } from "lucide-react";
import { sites } from "@/data/sites";
import { groupByCategory } from "@/lib/site-utils";
import type { Site } from "@/lib/types";

const groupedSites = groupByCategory(sites);

export function CommandPalette({ onOpenSite }: { onOpenSite: (site: Site) => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [shortcut, setShortcut] = useState("Ctrl+B");

  useEffect(() => {
    if (/Mac|iPhone|iPad|iPod/i.test(window.navigator.platform)) setShortcut("⌘B");

    function handleKeyDown(event: KeyboardEvent) {
      if (event.repeat || event.isComposing || !(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== "b") return;
      const dialog = dialogRef.current;
      if (!dialog) return;

      event.preventDefault();
      if (dialog.open) dialog.close();
      else setOpen(true);
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (open && dialog && !dialog.open) {
      dialog.showModal();
      inputRef.current?.focus({ preventScroll: true });
    }
  }, [open]);

  return (
    <>
      <button
        type="button"
        className="header-action focus-ring"
        aria-haspopup="dialog"
        aria-label="打开快捷搜索"
        title={`打开快捷搜索（${shortcut}）`}
        onClick={() => setOpen(true)}
      >
        <Keyboard size={18} aria-hidden="true" />
        <kbd className="hidden text-xs font-medium md:inline">{shortcut}</kbd>
      </button>
      <dialog
        ref={dialogRef}
        className="command-dialog"
        aria-label="快捷搜索"
        onClose={() => setOpen(false)}
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
      >
        {open && <Command label="搜索网站" loop>
          <div className="flex items-center gap-3 border-b border-line px-4">
            <Search className="h-5 w-5 shrink-0 text-zinc-500" aria-hidden="true" />
            <Command.Input
              ref={inputRef}
              aria-label="快捷搜索关键词"
              placeholder="搜索站名、网址或标签"
              className="h-14 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-zinc-500"
            />
            <button type="button" className="focus-ring grid h-9 w-9 place-items-center rounded-lg text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800" aria-label="关闭快捷搜索" onClick={() => dialogRef.current?.close()}>
              <X size={18} aria-hidden="true" />
            </button>
          </div>

          <Command.List className="max-h-[55dvh] overflow-y-auto p-2 thin-scrollbar">
            <Command.Empty className="px-3 py-10 text-center text-sm text-zinc-600 dark:text-zinc-400">
              没有找到匹配的网站
            </Command.Empty>

            {groupedSites.map((group) => (
              <Command.Group
                key={group.category}
                heading={group.category}
                className="py-1 text-zinc-600 dark:text-zinc-400 [&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:pb-1.5 [&_[cmdk-group-heading]]:pt-2 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-medium"
              >
                {group.sites.map((site) => (
                  <Command.Item
                    key={site.id}
                    value={site.id}
                    keywords={[site.name, site.url, site.description, site.category, site.group, site.studentFit, ...site.tags]}
                    onSelect={() => {
                      onOpenSite(site);
                      dialogRef.current?.close();
                    }}
                    className="flex cursor-pointer select-none items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-sm text-ink outline-none aria-selected:bg-emerald-50 dark:text-zinc-50 dark:aria-selected:bg-emerald-950"
                  >
                    <div className="min-w-0 text-left">
                      <div className="truncate font-medium">{site.name}</div>
                      <div className="mt-0.5 truncate text-xs text-zinc-600 dark:text-zinc-400">{site.description}</div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                      <span className="hidden rounded-full bg-zinc-100 px-2 py-1 dark:bg-zinc-800 sm:inline">{site.access}</span>
                      <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                    </div>
                  </Command.Item>
                ))}
              </Command.Group>
            ))}
          </Command.List>

          <div className="hidden justify-between border-t border-line px-4 py-2.5 text-xs text-zinc-600 dark:text-zinc-400 sm:flex">
            <span>↑ ↓ 选择</span>
            <span>Enter 打开 · Esc 关闭</span>
          </div>
        </Command>}
      </dialog>
    </>
  );
}
