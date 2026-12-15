"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { ArrowDown, ArrowUp, Eye, EyeOff, Pencil, Plus, Star, X } from "lucide-react";
import { saveCatalogDraft, publishCatalogDraft } from "@/app/admin/actions";
import { catalogDraftSchema, visibleCatalog, type CatalogDraft } from "@/lib/catalog-model";
import { SiteIcon } from "@/components/site-directory";
import s from "@/app/admin/admin.module.css";

type Entry = CatalogDraft["sites"][number];
type EditorProps = {
  initialDraft: CatalogDraft;
  initialRevision: number;
  mode: "demo" | "live";
  publicationReady: boolean;
};
type Panel = { kind: "site"; site?: Entry } | { kind: "category"; name?: string } | { kind: "publish" };
const demoKey = "campus-nav:admin-demo:draft:v1";
const publishedKey = "campus-nav:admin-demo:published:v1";

function readDemo() {
  const raw = localStorage.getItem(demoKey);
  if (raw === null) return null;
  const value = JSON.parse(raw);
  if (!Number.isSafeInteger(value.revision) || value.revision < 0) throw Error("Invalid revision");
  return { draft: catalogDraftSchema.parse(value.draft), revision: value.revision as number };
}

function swap<T>(rows: T[], a: number, b: number) {
  const next = rows.slice();
  [next[a], next[b]] = [next[b], next[a]];
  return next;
}

function Modal({ title, close, children }: {title: string; close: () => void; children: ReactNode}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { dialog.current?.showModal(); }, []);
  return (
    <dialog ref={dialog} className={s.modal} aria-labelledby="editor-dialog-title"
      onCancel={(e) => { e.preventDefault(); close(); }}>
      <div className={s.line}>
        <h3 id="editor-dialog-title">{title}</h3>
        <button type="button" aria-label="关闭" onClick={close}><X size={18} /></button>
      </div>
      {children}
    </dialog>
  );
}

function Move({ name, index, count, move }: {
  name: string; index: number; count: number; move: (to: number) => void;
}) {
  return <>
    <button type="button" aria-label={"上移 " + name} title="上移" disabled={!index} onClick={() => move(index - 1)}><ArrowUp size={17} /></button>
    <button type="button" aria-label={"下移 " + name} title="下移" disabled={index === count - 1} onClick={() => move(index + 1)}><ArrowDown size={17} /></button>
  </>;
}

export default function CatalogEditor({ initialDraft, initialRevision, mode, publicationReady }: EditorProps) {
  const demo = mode === "demo";
  const [draft, setDraft] = useState(initialDraft);
  const [revision, setRevision] = useState(initialRevision);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState<"save" | "publish" | null>(null);
  const [notice, setNotice] = useState("");
  const [panel, setPanel] = useState<Panel | null>(null);
  const [error, setError] = useState("");
  const [manage, setManage] = useState(false);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [filter, setFilter] = useState("");
  const [demoReady, setDemoReady] = useState(!demo);

  useEffect(() => {
    if (!demo) return;
    try {
      const cached = readDemo();
      if (cached) {
        setDraft(cached.draft);
        setRevision(cached.revision);
        setNotice("已恢复本机草稿");
      }
      setDemoReady(true);
    } catch {
      setNotice("无法读取本机草稿。请检查浏览器存储权限或换一个浏览器尝试。");
    }
  }, [demo]);

  useEffect(() => {
    if (!dirty && (!panel || panel.kind === "publish")) return;
    function warn(e: BeforeUnloadEvent) { e.preventDefault(); e.returnValue = true; }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, panel]);

  const { sites, categories } = draft;
  const visible = sites.filter(site => !site.hidden);
  const featured = visible.filter(site => site.featured ?? site.niche);
  const rows = sites.filter(site =>
    (!category || site.category === category) &&
    (!filter || (filter === "hidden" ? site.hidden : filter === "featured" ? featured.includes(site) : !site.hidden)) &&
    [site.name, site.url, site.group, ...site.tags].join(" ").toLowerCase().includes(query.trim().toLowerCase())
  );
  const editing = panel?.kind === "site" ? panel.site : undefined;
  const canSave = dirty || revision === 0;
  const canPublish = !dirty && revision > 0 && (demo || publicationReady);
  const publishLabel = demo ? "模拟发布" : "发布到首页";

  function open(next: Panel | null) {
    setError("");
    setPanel(next);
  }

  function change(next: CatalogDraft) {
    const parsed = catalogDraftSchema.safeParse(next);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      const message = issue.path.includes("tags") ? "最多 16 个标签，每个不超过 36 个字符。" :
        issue.message === "必填" ? "请填写所有必填项，不能只输入空格。" : issue.message;
      if (panel) setError(message); else setNotice(message);
      return false;
    }
    setDraft(parsed.data);
    setDirty(true);
    setNotice("");
    open(null);
    return true;
  }

  function apply(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fields = new FormData(e.currentTarget);
    const get = (key: string) => String(fields.get(key) ?? "").trim();
    const name = get("name");
    if (panel?.kind === "category") {
      const old = panel.name;
      const next = old ? categories.map(cat => cat === old ? name : cat) : [...categories, name];
      if (change({ categories: next, sites: sites.map(site => site.category === old ? { ...site, category: name } : site) })
        && old === category) setCategory(name);
      return;
    }
    const site: Entry = {
      ...editing, id: editing?.id ?? crypto.randomUUID(), name, url: get("url"),
      category: get("category"), group: get("group"), tags: get("tags").split(/[,，]/).map(tag => tag.trim()).filter(Boolean),
      region: get("region") as Entry["region"], access: get("access") as Entry["access"],
      description: get("description"), studentFit: get("studentFit"), reason: get("reason"),
      featured: fields.has("featured"), hidden: fields.has("hidden")
    };
    if (change({ categories, sites: editing ? sites.map(row => row === editing ? site : row) : [site, ...sites] })) {
      if (!editing) { setQuery(""); setFilter(""); }
      if (category && category !== site.category) setCategory(site.category);
    }
  }

  async function commit(operation: "save" | "publish") {
    const publish = operation === "publish";
    if (busy || !demoReady || (publish ? !canPublish : !canSave)) return;
    open(null);
    setBusy(operation);
    setNotice("");
    try {
      const valid = catalogDraftSchema.parse(draft);
      if (demo) {
        function write() {
          if ((readDemo()?.revision ?? initialRevision) !== revision) {
            setNotice("另一个标签页已更新草稿。请保留自己的修改记录，再刷新页面。");
            return;
          }
          const snapshot = publish ? visibleCatalog(valid) : valid;
          if (publish && !snapshot.sites.length) {
            setNotice("请至少保留一个可见网站。");
            return;
          }
          const next = publish ? revision : revision + 1;
          localStorage.setItem(publish ? publishedKey : demoKey, JSON.stringify({ draft: snapshot, revision: next }));
          setRevision(next);
          setDirty(false);
          setNotice(publish ? "已模拟发布到本机，线上首页未改变。" : "草稿已保存到本机。");
        }
        if (navigator.locks) await navigator.locks.request(demoKey, write);
        else write();
        return;
      }
      const result = publish ? await publishCatalogDraft(revision) : await saveCatalogDraft(valid, revision);
      setNotice(result.message);
      if (result.ok) {
        if (result.revision !== undefined) setRevision(result.revision);
        setDirty(false);
      }
    } catch {
      setNotice(demo ? "未能写入，请检查浏览器存储权限和剩余空间。" : "无法确认操作结果，请检查网络和登录状态，再核对版本。");
    } finally { setBusy(null); }
  }

  return (
    <section className={s.editor} aria-label="目录编辑器">
      <fieldset disabled={!!busy || !demoReady}>
        <div className={s.toolbar}>
          <div className={s.line}>
            <div>
              <h2>网站目录</h2>
              <p>{visible.length} 个展示中 · {sites.length - visible.length} 个隐藏 · {categories.length} 个分类</p>
            </div>
            <div className={s.actions}>
              <button type="button" disabled={!canSave} onClick={() => commit("save")}>{busy === "save" ? "保存中…" : "保存草稿"}</button>
              <button type="button" className={s.primary} disabled={!canPublish} onClick={() => open({kind: "publish"})}>
                {busy === "publish" ? "发布中…" : publishLabel}
              </button>
            </div>
          </div>
          <p role="status" className={s.status}><strong>{dirty ? "有未保存的修改" : revision ? "草稿版本 " + revision : "初始目录，请先保存草稿再发布"}</strong> {notice}</p>
          {!demo && !publicationReady && <p>当前环境未开放发布，可以先编辑草稿。</p>}
        </div>

        <div className={s.line}>
          <div className={s.switcher}>
            <button type="button" aria-pressed={!manage} onClick={() => setManage(false)}>网站管理</button>
            <button type="button" aria-pressed={manage} onClick={() => setManage(true)}>分类管理</button>
          </div>
          <button type="button" className={s.primary} disabled={manage ? categories.length >= 32 : sites.length >= 250}
            onClick={() => open(manage ? { kind: "category" } : { kind: "site" })}><Plus size={16}/>{manage ? "新增分类" : "新增网站"}</button>
        </div>

        {manage ? <>
          <p>重命名会同步更新该分类下的所有网站，空分类可以移除。</p>
          <ol>
            {categories.map((cat, i) => {
              const count = sites.filter(site => site.category === cat).length;
              return <li key={cat} className={s.row}>
                <div className={s.name}><strong>{cat}</strong><p>{count} 个网站</p></div>
                <div className={s.actions}>
                  <Move name={cat} index={i} count={categories.length} move={to => change({...draft, categories: swap(categories, i, to)})} />
                  <button type="button" onClick={() => open({ kind: "category", name: cat })}>重命名</button>
                  {!count && categories.length > 1 && <button type="button" onClick={() => {
                    change({...draft, categories: categories.filter(x => x !== cat)});
                    if (category === cat) setCategory("");
                  }}>移除</button>}
                </div>
              </li>;
            })}
          </ol>
        </> : <>
          <div className={s.filters}>
            <input type="search" aria-label="搜索目录" placeholder="搜索网站、网址、标签" value={query} onChange={e => setQuery(e.target.value)} />
            <select aria-label="按分类筛选" value={category} onChange={e => setCategory(e.target.value)}>
              <option value="">全部分类</option>
              {categories.map(cat => <option key={cat}>{cat}</option>)}
            </select>
            <select aria-label="按状态筛选" value={filter} onChange={e => setFilter(e.target.value)}>
              <option value="">全部状态</option><option value="visible">展示中</option>
              <option value="featured">精选</option><option value="hidden">已隐藏</option>
            </select>
          </div>
          <p>找到 {rows.length} 个网站{featured.length > 12 && " · 首页精选只展示前 12 个，请按需排序"}</p>
          <ol>
            {rows.map((site, i) => {
              const pinned = !!(site.featured ?? site.niche);
              const update = (patch: Partial<Entry>) => change({...draft, sites: sites.map(row => row === site ? {...row, ...patch} : row)});
              return <li className={s.row} key={site.id}>
                <div className={s.identity}>
                  <SiteIcon site={site} />
                  <div className={s.name}>
                    <strong>{site.name}</strong>{site.hidden && <span>已隐藏</span>}
                    <p title={site.url}>{site.url}</p>
                  </div>
                </div>
                <div className={s.meta}>{site.category}<p>{site.access}</p></div>
                <div className={s.actions}>
                  <Move name={site.name} index={i} count={rows.length}
                    move={to => change({...draft, sites: swap(sites, sites.indexOf(site), sites.indexOf(rows[to]))})} />
                  <button type="button" aria-pressed={pinned} title={pinned ? "取消精选" : "设为精选"}
                    aria-label={"精选 " + site.name} onClick={() => update({ featured: !pinned })}>
                    <Star size={17} fill={pinned ? "currentColor" : "none"}/>
                  </button>
                  <button type="button" title={site.hidden ? "恢复展示" : "隐藏"}
                    aria-label={(site.hidden ? "恢复展示 " : "隐藏 ") + site.name} onClick={() => update({ hidden: !site.hidden })}>
                    {site.hidden ? <EyeOff size={17}/> : <Eye size={17}/>}
                  </button>
                  <button type="button" aria-label={"编辑 " + site.name} onClick={() => open({ kind: "site", site })}>
                    <Pencil size={15}/>编辑
                  </button>
                </div>
              </li>;
            })}
          </ol>
          {!rows.length && <p className={s.empty}>没有符合条件的网站。</p>}
        </>}
      </fieldset>

      {panel?.kind === "publish" && <Modal title={publishLabel} close={() => open(null)}>
        <p>草稿版本 {revision} · {visible.length} 个网站将展示，{sites.length - visible.length} 个将隐藏。</p>
        <p>{demo ? "仅保存本机模拟发布快照，不会修改线上首页。" : "确认后，访客将看到此版本的目录。隐藏只影响展示，不能替代访问权限控制。"}</p>
        <div className={s.footer}>
          <button type="button" onClick={() => open(null)}>取消</button>
          <button type="button" className={s.primary} onClick={() => commit("publish")}>{demo ? "确认模拟发布" : "确认发布"}</button>
        </div>
      </Modal>}

      {panel && panel.kind !== "publish" && <Modal close={() => open(null)}
        title={panel.kind === "category" ? (panel.name ? "重命名分类" : "新增分类") : (editing ? "编辑网站" : "新增网站")}>
        <form onSubmit={apply}>
          {panel.kind === "category" ? <label>分类名称
            <input name="name" defaultValue={panel.name} maxLength={36} required />
          </label> : <>
            {editing && <p>固定 ID：{editing.id}</p>}
            <div className={s.fields}>
              <label>网站名称<input name="name" required maxLength={100} defaultValue={editing?.name} /></label>
              <label>网址<input type="url" name="url" placeholder="https://" required maxLength={2048} defaultValue={editing?.url} /></label>
              <label>分类<select name="category" defaultValue={editing?.category || category || categories[0]}>
                {categories.map(cat => <option key={cat}>{cat}</option>)}
              </select></label>
              <label>分组<input name="group" required maxLength={60} list="editor-groups" defaultValue={editing?.group ?? (category || categories[0])} /></label>
              <datalist id="editor-groups">{Array.from(new Set(sites.map(site => site.group))).map(group => <option key={group} value={group} />)}</datalist>
              <label>地区<select name="region" defaultValue={editing?.region}><option>国内</option><option>国外</option></select></label>
              <label>访问条件<select name="access" defaultValue={editing?.access ?? "部分可用"}>
                {["国内可用", "需要代理", "部分可用", "仅本人登录"].map(item => <option key={item}>{item}</option>)}
              </select></label>
            </div>
            <label>网站说明<textarea name="description" required rows={2} maxLength={500} defaultValue={editing?.description}/></label>
            <details>
              <summary>标签、适用场景和推荐理由（选填）</summary>
              <label>标签<input name="tags" placeholder="用逗号分隔" defaultValue={editing?.tags.join("，")} /></label>
              <label>适用场景<input name="studentFit" maxLength={360} defaultValue={editing?.studentFit} /></label>
              <label>推荐理由<textarea name="reason" rows={2} maxLength={500} defaultValue={editing?.reason} /></label>
            </details>
            <div className={s.checks}>
              <label><input type="checkbox" name="featured" defaultChecked={editing?.featured ?? editing?.niche} />精选</label>
              <label><input type="checkbox" name="hidden" defaultChecked={editing?.hidden} />隐藏网站</label>
            </div>
          </>}
          {error && <p className={s.error} role="alert">{error}</p>}
          <div className={s.footer}>
            <button type="button" onClick={() => open(null)}>取消</button>
            <button className={s.primary} type="submit">应用修改</button>
          </div>
        </form>
      </Modal>}
    </section>
  );
}
