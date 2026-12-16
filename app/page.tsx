import { showAdminEntry } from "@/lib/admin-config";
import HomePage from "@/components/home-page";
import { getPublishedCatalog } from "@/lib/catalog-public";
import { visibleCatalog } from "@/lib/catalog-model";

export const revalidate = 60;

export default async function Page() {
  const catalog = visibleCatalog(await getPublishedCatalog());
  return <HomePage sites={catalog.sites} categories={catalog.categories} showAdmin={showAdminEntry()} />;
}
