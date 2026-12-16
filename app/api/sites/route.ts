import { NextResponse } from "next/server";
import { getPublishedCatalog } from "@/lib/catalog-public";
import { visibleCatalog } from "@/lib/catalog-model";

export const revalidate = 60;

export async function GET() {
  const { sites, categories } = visibleCatalog(await getPublishedCatalog());
  return NextResponse.json({ total: sites.length, data: sites, categories });
}
