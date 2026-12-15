import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { adminConfig, uncachedFetch } from "@/lib/admin-config";

// A Server Component cannot persist rotated refresh tokens. Refresh on GET
// only; every server action and page verifies identity + database access itself.
export async function middleware(request: NextRequest) {
  const config = adminConfig();
  if (!config || request.method !== "GET") return NextResponse.next();
  let response = NextResponse.next({ request });
  const client = createServerClient(config.url, config.key, {
    cookieOptions: config.cookieOptions,
    global: { fetch: uncachedFetch },
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(updated, headers) {
        for (const { name, value } of updated) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of updated) response.cookies.set(name, value, options);
        for (const [name, value] of Object.entries(headers)) response.headers.set(name, value);
      },
    },
  });
  // No identity decisions are made here. The page can show a generic error
  // during an Auth outage without blocking the public directory.
  await client.auth.getUser().catch(() => null);
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

export const config = { matcher: ["/admin"] };
