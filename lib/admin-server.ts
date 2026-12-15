import "server-only";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { adminConfig, uncachedFetch } from "@/lib/admin-config";
import { catalogDraftSchema, makeInitialDraft, type CatalogDraft } from "@/lib/catalog-model";
import { canPublishCatalog } from "@/lib/catalog-public";

export function adminClient(writable: boolean) {
  const config = adminConfig();
  if (!config) return null;
  const jar = cookies();
  const db = createServerClient(config.url, config.key, {
    cookieOptions: config.cookieOptions,
    global: { fetch: uncachedFetch },
    cookies: {
      getAll: () => jar.getAll(),
      setAll(updated) {
        // On page renders the middleware handles refresh. Only actions may
        // set cookies here; there is no browser-side Supabase client.
        if (writable) {
          for (const { name, value, options } of updated) jar.set(name, value, options);
        }
      },
    },
  });
  return { db, owner: config.owner, environment: config.environment };
}

type AdminClient = NonNullable<ReturnType<typeof adminClient>>;

export async function authorizeAdmin(client: AdminClient) {
  const { db, owner, environment } = client;
  const { data: { user }, error } = await db.auth.getUser();
  if (error || !user) return { mode: "signed-out" } as const;
  if (user.id !== owner || user.is_anonymous || !user.email || !user.email_confirmed_at) {
    return { mode: "denied" } as const;
  }
  const allowed = await db.from("campus_admins").select("user_id")
    .eq("environment", environment).eq("user_id", owner).maybeSingle();
  if (allowed.error || !allowed.data) return { mode: "denied" } as const;
  return { mode: "live", email: user.email } as const;
}

export async function loadAdminDraft(client: AdminClient) {
  const { db, owner, environment } = client;
  const { data, error } = await db.from("campus_catalog_drafts").select("revision,draft")
    .eq("environment", environment).eq("owner_id", owner).maybeSingle();
  if (error) throw new Error("Cannot read catalog draft");
  if (!data) return { draft: makeInitialDraft(), revision: 0 };
  if (!Number.isSafeInteger(data.revision) || data.revision <= 0) throw new Error("Invalid revision");
  return { draft: catalogDraftSchema.parse(data.draft), revision: data.revision as number };
}

export type AdminState =
  | { mode: "setup" | "signed-out" | "denied" }
  | { mode: "live"; draft: CatalogDraft; revision: number; email: string; publicationReady: boolean };

export async function getAdminState(): Promise<AdminState> {
  const client = adminClient(false);
  if (!client) return { mode: "setup" };
  try {
    const auth = await authorizeAdmin(client);
    if (auth.mode !== "live") return auth;
    return { ...auth, ...await loadAdminDraft(client), publicationReady: canPublishCatalog() };
  } catch {
    return { mode: "denied" };
  }
}
