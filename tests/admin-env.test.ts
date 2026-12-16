// Run with --conditions=react-server. All values are synthetic and scoped to this test process.
import assert from "node:assert/strict";
import test from "node:test";
import { adminConfig, catalogEnvironment, previewAdminSetupIssues, showAdminEntry } from "../lib/admin-config";

test("admin access requires explicit matching environment and valid server configuration", (t) => {
  const original = process.env;
  t.after(() => { process.env = original; });
  const valid = {
    NODE_ENV: "test" as const,
    VERCEL: "1",
    VERCEL_ENV: "preview",
    CAMPUS_CATALOG_ENV: "preview",
    SUPABASE_URL: "https://previewtest.supabase.co",
    SUPABASE_PUBLISHABLE_KEY: "sb_publishable_dummy",
    CAMPUS_ADMIN_USER_ID: "00000000-0000-4000-8000-000000000001",
  };
  process.env = { ...valid };
  assert.deepEqual(previewAdminSetupIssues(), []);
  assert.equal(showAdminEntry(), true);
  process.env = { ...valid, SUPABASE_URL: "" };
  assert.equal(showAdminEntry(), true, "preview setup remains accessible");
  process.env = { ...valid };
  const config = adminConfig();
  assert.ok(config);
  assert.equal(config.environment, "preview");
  assert.equal(config.cookieOptions.secure, true);
  assert.equal(config.cookieOptions.httpOnly, true);
  assert.equal(config.cookieOptions.path, "/admin");
  for (const name of Object.keys(valid).filter((k) => k !== "VERCEL" && k !== "NODE_ENV")) {
    process.env = { ...valid, [name]: "" };
    assert.equal(adminConfig(), null, name);
  }
  process.env = { ...valid, VERCEL_ENV: "production" };
  assert.equal(showAdminEntry(), false, "never use preview configuration on production");
  assert.equal(catalogEnvironment(), null);
  assert.equal(adminConfig(), null);
  process.env = { ...valid, VERCEL_ENV: "production", CAMPUS_CATALOG_ENV: "production" };
  assert.equal(adminConfig()?.environment, "production");
  assert.equal(showAdminEntry(), true);
  for (const name of ["CAMPUS_ADMIN_USER_ID", "SUPABASE_URL", "SUPABASE_PUBLISHABLE_KEY", "CAMPUS_CATALOG_ENV"]) {
    process.env = { ...valid, VERCEL_ENV: "production", CAMPUS_CATALOG_ENV: "production", [name]: "" };
    assert.equal(showAdminEntry(), false, name);
  }
  process.env = { ...valid, VERCEL_ENV: "", VERCEL: "" };
  assert.equal(catalogEnvironment(), null, "local builds cannot implicitly use preview");
  assert.equal(showAdminEntry(), false);
  process.env = { ...valid, SUPABASE_PUBLISHABLE_KEY: "sb_secret_dummy" };
  assert.equal(adminConfig(), null);
  assert.deepEqual(previewAdminSetupIssues(), ["SUPABASE_PUBLISHABLE_KEY"]);
  process.env = { ...valid, VERCEL_ENV: "production", SUPABASE_PUBLISHABLE_KEY: "" };
  assert.deepEqual(previewAdminSetupIssues(), []);
});
