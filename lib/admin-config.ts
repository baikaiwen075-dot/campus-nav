import "server-only";

// Shared by the Edge cookie refresher and Node handlers. Never infer a production
// target from a local build. Configure separate projects and stores per target.
export function catalogEnvironment() {
  const actual = process.env.VERCEL_ENV || (process.env.VERCEL ? undefined : "development");
  if (actual !== "development" && actual !== "preview" && actual !== "production") return null;
  return process.env.CAMPUS_CATALOG_ENV === actual ? actual : null;
}

export function adminConfig() {
  const environment = catalogEnvironment();
  const url = process.env.SUPABASE_URL?.trim().replace(/\/$/, "");
  const key = process.env.SUPABASE_PUBLISHABLE_KEY?.trim();
  const owner = process.env.CAMPUS_ADMIN_USER_ID?.trim().toLowerCase();
  if (!environment || !url || !/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url)
    || !key?.startsWith("sb_publishable_") || !owner
    || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(owner)) return null;
  return {
    environment, url, key, owner,
    cookieOptions: {
      name: "campus-admin-" + environment,
      httpOnly: true, secure: environment !== "development",
      sameSite: "lax" as const, path: "/admin",
    },
  };
}

export const uncachedFetch: typeof fetch = (input, init) =>
  fetch(input, { ...init, cache: "no-store" });
