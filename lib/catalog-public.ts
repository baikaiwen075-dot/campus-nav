import "server-only";
import { get, put } from "@vercel/blob";
import { revalidateTag, unstable_cache } from "next/cache";
import { z } from "zod";
import { catalogEnvironment } from "@/lib/admin-config";
import { catalogDraftSchema, makeInitialDraft, visibleCatalog, type CatalogDraft } from "@/lib/catalog-model";

const snapshotSchema = z.object({
  revision: z.number().int().positive(),
  catalog: catalogDraftSchema,
});

function snapshotPath() {
  const env = catalogEnvironment();
  return env && process.env.BLOB_READ_WRITE_TOKEN?.trim() ? `campus-nav/${env}/catalog-v1.json` : null;
}

export function canPublishCatalog() {
  return snapshotPath() !== null;
}

function publicCopy(draft: CatalogDraft): CatalogDraft {
  const catalog = visibleCatalog(catalogDraftSchema.parse(draft));
  if (!catalog.sites.length) throw new Error("Empty publication");
  return catalog;
}

// Bypass the Blob CDN for read/compare/write. Cache *only* validated public
// data in Next, never credentials, Supabase drafts or errors.
async function readSnapshot(path: string) {
  const result = await get(path, {
    access: "private", token: process.env.BLOB_READ_WRITE_TOKEN, useCache: false,
    abortSignal: AbortSignal.timeout(5000),
  });
  if (result === null) return null;
  if (result.statusCode !== 200 || !result.blob.etag || result.blob.size > 1_000_000) {
    throw new Error("Invalid publication");
  }
  const data = snapshotSchema.parse(await new Response(result.stream).json());
  return { etag: result.blob.etag, revision: data.revision, catalog: publicCopy(data.catalog) };
}

export async function getPublishedCatalog(): Promise<CatalogDraft> {
  const path = snapshotPath();
  if (path) {
    try {
      const load = unstable_cache(async () => (await readSnapshot(path))?.catalog ?? null,
        ["campus-public-v1", path], { tags: [path], revalidate: 60 });
      const catalog = await load();
      if (catalog) return catalog;
    } catch {
      // Do not leak an SDK error, token, or private URL to the public response.
      console.warn("CampusNav: unavailable or invalid publication; serving built-in catalog.");
    }
  }
  return visibleCatalog(makeInitialDraft());
}

// Server-only; the publish action supplies a fresh authorized database read,
// not a draft supplied by the browser.
export async function writePublishedCatalog(draft: CatalogDraft, revision: number) {
  const path = snapshotPath();
  if (!path) throw new Error("Publication is not configured");
  const snapshot = snapshotSchema.parse({ revision, catalog: publicCopy(draft) });
  const previous = await readSnapshot(path);
  if (previous && previous.revision > revision) throw new Error("Stale publication");
  if (previous?.revision === revision) {
    if (JSON.stringify(previous.catalog) !== JSON.stringify(snapshot.catalog)) {
      throw new Error("Publication conflict");
    }
  } else {
    await put(path, JSON.stringify(snapshot), {
      access: "private", token: process.env.BLOB_READ_WRITE_TOKEN,
      addRandomSuffix: false, contentType: "application/json", cacheControlMaxAge: 60,
      ...(previous ? { ifMatch: previous.etag } : { allowOverwrite: false }),
      abortSignal: AbortSignal.timeout(10000),
    });
  }
  revalidateTag(path);
}
