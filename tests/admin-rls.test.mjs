// Offline only: real migration in disposable PostgreSQL (PGlite), with a minimal
// stand-in for Supabase's auth.uid(). No service URL, credentials, or remote I/O.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import test from "node:test";
const { PGlite } = createRequire(import.meta.url)("@electric-sql/pglite");

test("catalog migration: role isolation, ownership and revision conflicts", async (t) => {
  const db = new PGlite();
  t.after(() => db.close());
  const owner = "00000000-0000-4000-8000-000000000001";
  const other = "00000000-0000-4000-8000-000000000002";
  const sample = JSON.stringify({ categories: ["测试"], sites: [] });
  await db.exec(`
    create role anon;
    create role authenticated;
    create schema auth;
    create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql as
      $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema auth to authenticated, anon;
  `);
  const migration = new URL("../supabase/migrations/202612150001_campus_catalog.sql", import.meta.url);
  await db.exec(await readFile(migration, "utf8"));
  await db.query("insert into auth.users values ($1), ($2)", [owner, other]);
  await db.query("insert into public.campus_admins values ($1, 'preview')", [owner]);

  async function signIn(user) {
    await db.exec("set role authenticated");
    await db.query("select set_config('request.jwt.claim.sub', $1, false)", [user]);
  }
  const read = () => db.query("select * from public.campus_catalog_drafts");
  const createDraft = (user, env) => db.query(
    "insert into public.campus_catalog_drafts (environment,owner_id,draft) values ($1,$2,$3) returning revision",
    [env, user, sample]
  );
  const save = (revision) => db.query(
    "update public.campus_catalog_drafts set draft = $1 where environment = 'preview' and revision = $2 returning revision",
    [sample, revision]
  );

  await signIn(owner);
  assert.deepEqual((await createDraft(owner, "preview")).rows, [{ revision: 1 }]);
  assert.deepEqual((await save(1)).rows, [{ revision: 2 }]);
  assert.deepEqual((await save(1)).rows, [], "old tabs cannot overwrite the saved revision");
  await assert.rejects(createDraft(owner, "production"), { code: "42501" });
  await assert.rejects(db.exec("update public.campus_catalog_drafts set revision = 8"), { code: "42501" });
  await assert.rejects(db.exec("delete from public.campus_catalog_drafts"), { code: "42501" });
  await assert.rejects(db.exec("update public.campus_catalog_drafts set draft = '{}'"), { code: "23514" });

  await signIn(other);
  assert.deepEqual((await read()).rows, []);
  assert.deepEqual((await db.query("select * from public.campus_admins")).rows, []);
  assert.deepEqual((await save(2)).rows, []);
  await assert.rejects(createDraft(other, "production"), { code: "42501" });
  await assert.rejects(db.exec("delete from public.campus_admins"), { code: "42501" });

  await db.exec("reset role; set role anon");
  await assert.rejects(read(), { code: "42501" });
  await assert.rejects(createDraft(other, "development"), { code: "42501" });
  await db.exec("reset role");
  await signIn(owner);
  assert.deepEqual((await read()).rows.map((r) => [r.owner_id, r.revision, r.draft]), [
    [owner, 2, JSON.parse(sample)],
  ]);
});
