"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { adminConfig } from "@/lib/admin-config";
import { adminClient, authorizeAdmin, loadAdminDraft } from "@/lib/admin-server";
import { catalogDraftSchema, visibleCatalog, type CatalogDraft } from "@/lib/catalog-model";
import { canPublishCatalog, writePublishedCatalog } from "@/lib/catalog-public";

type Result = { ok: boolean; message: string; revision?: number };
const fail = (message: string) => ({ ok: false, message });
const expired = "请重新登录管理员账号后再试。";
const conflict = "草稿已在其他窗口更新，请备份本页修改后刷新再试。";
const validRevision = (value: number) => Number.isSafeInteger(value) && value >= 0 && value < 2147483647;

function clearSession() {
  const options = adminConfig()?.cookieOptions;
  if (!options) return;
  const jar = cookies();
  const { name, ...attributes } = options;
  for (const cookie of jar.getAll()) {
    if (cookie.name === name || cookie.name.startsWith(name + ".")) {
      jar.set(cookie.name, "", { ...attributes, maxAge: 0 });
    }
  }
}

export async function adminSignIn(_previous: { ok: boolean; message: string }, formData: FormData) {
  const client = adminClient(true);
  if (!client) return fail("管理后台尚未配置。");
  const email = formData.get("email");
  const password = formData.get("password");
  if (typeof email !== "string" || !email.trim() || email.length > 254 ||
    typeof password !== "string" || !password || password.length > 256) {
    return fail("请填写有效的邮箱和密码。");
  }
  try {
    const result = await client.db.auth.signInWithPassword({ email: email.trim(), password });
    if (result.error || (await authorizeAdmin(client)).mode !== "live") {
      if (result.data.session) await client.db.auth.signOut({ scope: "local" });
      clearSession();
      return fail("登录失败，请检查凭据和管理员授权。");
    }
  } catch {
    clearSession();
    return fail("登录服务暂不可用，请稍后再试。");
  }
  revalidatePath("/admin");
  return { ok: true, message: "已登录。" };
}

export async function adminSignOut() {
  const client = adminClient(true);
  try {
    await client?.db.auth.signOut({ scope: "local" });
  } catch {
    // Even when the remote Auth endpoint is unavailable, clear this browser.
  } finally {
    clearSession();
    revalidatePath("/admin");
  }
}

export async function saveCatalogDraft(draft: CatalogDraft, revision: number): Promise<Result> {
  const client = adminClient(true);
  if (!client || !validRevision(revision)) return fail(expired);
  try {
    if ((await authorizeAdmin(client)).mode !== "live") return fail(expired);
    const parsed = catalogDraftSchema.safeParse(draft);
    if (!parsed.success) return fail("目录格式有误，请检查分类、网址和重复 ID。");
    if (Buffer.byteLength(JSON.stringify(parsed.data)) > 750000) return fail("草稿过大，请精简内容。");
    const { db, environment, owner } = client;
    const table = db.from("campus_catalog_drafts");
    const mutation = revision === 0
      ? table.insert({ environment, owner_id: owner, draft: parsed.data })
      : table.update({ draft: parsed.data }).eq("environment", environment)
        .eq("owner_id", owner).eq("revision", revision);
    const { data, error } = await mutation.select("revision").maybeSingle();
    if (error?.code === "23505" || (!error && !data)) return fail(conflict);
    if (error || !data || data.revision !== revision + 1) return fail("未能确认保存，请刷新核对。");
    return { ok: true, message: "草稿已保存，尚未发布。", revision: data.revision };
  } catch {
    return fail("未能确认保存，请保留本页修改并稍后核对。");
  }
}

export async function publishCatalogDraft(revision: number): Promise<Result> {
  const client = adminClient(true);
  if (!client || !canPublishCatalog()) return fail("此环境尚未配置发布存储。");
  if (!validRevision(revision) || revision === 0) return fail("请先保存草稿。");
  try {
    if ((await authorizeAdmin(client)).mode !== "live") return fail(expired);
    const saved = await loadAdminDraft(client);
    if (saved.revision !== revision) return fail(conflict);
    if (!visibleCatalog(saved.draft).sites.length) return fail("请至少保留一个可见网站。");
    await writePublishedCatalog(saved.draft, saved.revision);
    revalidatePath("/");
    revalidatePath("/api/sites");
    return { ok: true, message: "已发布到当前环境。", revision };
  } catch {
    return fail("未能确认发布，请检查当前环境的目录和存储配置后重试。");
  }
}
