import assert from "node:assert/strict";
import test from "node:test";
import { sites } from "../data/sites";
import { catalogDraftSchema, makeInitialDraft, visibleCatalog } from "../lib/catalog-model";
import { groupByCategory, searchSites } from "../lib/site-utils";

test("the bundled catalog is valid and preserves existing local bookmark IDs and ordering", () => {
  const seed = catalogDraftSchema.parse(makeInitialDraft());
  assert.deepEqual(seed.sites.map((s) => s.id), sites.map((s) => s.id));
  for (const id of ["chatgpt", "kimi", "github"]) {
    assert.ok(seed.sites.some((s) => s.id === id), id);
  }
  seed.sites[0].tags.push("edited");
  seed.categories.reverse();
  assert.deepEqual(makeInitialDraft().sites, sites);
  assert.notDeepEqual(makeInitialDraft().categories, seed.categories);
});

test("new categories, edited sites and their order survive a JSON round trip", () => {
  const draft = makeInitialDraft();
  const category = "回归测试";
  const moved = draft.sites.pop()!;
  const stableID = moved.id;
  draft.categories.unshift(category);
  draft.sites.unshift({ ...moved, name: "示例网站", category, url: "https://example.org/" });
  const restored = catalogDraftSchema.parse(JSON.parse(JSON.stringify(draft)));
  const visible = visibleCatalog(restored);
  const first = groupByCategory(visible.sites, visible.categories)[0];
  assert.equal(first.category, category);
  assert.equal(first.sites[0].id, stableID);
  assert.equal(searchSites(visible.sites, "示例网站")[0].url, "https://example.org/");
});

test("public projection drops hidden entries, their fields, and non-schema input", () => {
  const draft = makeInitialDraft();
  draft.sites[0].hidden = true;
  draft.categories.push("预留公开分类");
  draft.sites[0].description = "draft-only-example";
  draft.sites[1].hidden = false;
  const visible = visibleCatalog(catalogDraftSchema.parse({
    ...draft,
    privateMemo: "draft-only-example",
    sites: draft.sites.map((site) => ({ ...site, privateMemo: "draft-only-example" })),
  }));
  assert.equal(visible.sites.length, draft.sites.length - 1);
  assert.deepEqual(visible.categories, draft.categories);
  assert.ok(!visible.sites.some((site) => site.id === draft.sites[0].id));
  assert.ok(visible.sites.some((site) => site.id === draft.sites[1].id));
  assert.ok(!visible.sites.some((site) => "hidden" in site));
  assert.ok(!JSON.stringify(visible).includes("draft-only-example"));
  assert.deepEqual(visibleCatalog(visible), visible);
  assert.equal(draft.sites[0].hidden, true);
});

test("duplicate IDs, missing categories and reserved category labels are refused", () => {
  const draft = makeInitialDraft();
  const [first] = draft.sites;
  assert.ok(!catalogDraftSchema.safeParse({ ...draft, sites: [first, { ...first }] }).success);
  assert.ok(!catalogDraftSchema.safeParse({ ...draft, sites: [{ ...first, category: "不存在的分类" }] }).success);
  for (const extra of ["全部", "精选", " ", " " + draft.categories[0]]) {
    assert.ok(!catalogDraftSchema.safeParse({ ...draft, categories: [...draft.categories, extra] }).success);
  }
});

test("reject incomplete URLs, credentials, non-web schemes, blank titles and too many sites", () => {
  const draft = makeInitialDraft();
  const [first] = draft.sites;
  for (const url of ["example.org", "https://", "https://bad name", "ftp://example.org", "https://name:pass@example.org/"]) {
    assert.ok(!catalogDraftSchema.safeParse({ ...draft, sites: [{ ...first, url }] }).success, url);
  }
  assert.ok(!catalogDraftSchema.safeParse({ ...draft, sites: [{ ...first, name: " " }] }).success);
  const tooMany = Array.from({ length: 251 }, (_, i) => ({ ...first, id: "entry-" + i }));
  assert.ok(!catalogDraftSchema.safeParse({ ...draft, sites: tooMany }).success);
});
