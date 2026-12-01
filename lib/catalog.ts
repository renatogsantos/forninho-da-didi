import localCatalog from "@/content/catalog.json";
import { catalogSchema } from "@/lib/catalog-schema";
import { githubReady, readGithubCatalog } from "@/lib/github";

export async function getCatalog() {
  if (githubReady()) {
    try { return (await readGithubCatalog()).catalog; }
    catch { return catalogSchema.parse(localCatalog); }
  }
  return catalogSchema.parse(localCatalog);
}
