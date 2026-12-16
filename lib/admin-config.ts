import "server-only";

// Shared by the Edge cookie refresher and Node handlers. Never infer a production
// target from a local build. Configure separate projects and stores per target.
export function catalogEnvironment() {
  const actual = process.env.VERCEL_ENV || (process.env.VERCEL ? undefined : "development");
  if (actual !== "development" && actual !== "preview" && actual !== "production") return null;
  return process.env.CAMPUS_CATALOG_ENV === actual ? actual : null;
}

function readAdminSettings() {
  const environment = catalogEnvironment();
  const url = process.env.SUPABASE_URL?.trim().replace(/\/$/, "");
  const key = process.env.SUPABASE_PUBLISHABLE_KEY?.trim();
  const owner = process.env.CAMPUS_ADMIN_USER_ID?.trim().toLowerCase();
  const issues: string[] = [];
  if (!environment) issues.push("CAMPUS_CATALOG_ENV");
  if (!url || !/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url)) issues.push("SUPABASE_URL");
  if (!key?.startsWith("sb_publishable_")) issues.push("SUPABASE_PUBLISHABLE_KEY");
  if (!owner || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(owner)) issues.push("CAMPUS_ADMIN_USER_ID");
  return { environment, url, key, owner, issues };
}

// Only use in the protected Vercel preview UI. Never return values.
export function previewAdminSetupIssues() {
  return process.env.VERCEL_ENV === "preview" ? readAdminSettings().issues : [];
}

export function adminConfig() {
  const { environment, url, key, owner, issues } = readAdminSettings();
  if (issues.length || !environment || !url || !key || !owner) return null;
  return {
    environment, url, key, owner,
    cookieOptions: {
      name: "campus-admin-" + environment,
      httpOnly: true, secure: environment !== "development",
      sameSite: "lax" as const, path: "/admin",
    },
  };
}

// Only this flag goes to the client. /admin enforces authentication independently.
export function showAdminEntry() {
  return process.env.VERCEL_ENV === "preview" || adminConfig()?.environment === "production";
}

export const uncachedFetch: typeof fetch = (input, init) =>
  fetch(input, { ...init, cache: "no-store" });
