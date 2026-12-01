import { catalogSchema, type Catalog } from "@/lib/catalog-schema";
import { HttpError } from "@/lib/http";

export function githubReady() {
  return Boolean(process.env.GITHUB_TOKEN && process.env.GITHUB_OWNER && process.env.GITHUB_REPO);
}
function endpoint() {
  const owner = process.env.GITHUB_OWNER ?? "";
  const repo = process.env.GITHUB_REPO ?? "";
  if (!githubReady() || !/^[\w-]+$/.test(owner) || !/^[\w.-]+$/.test(repo)) throw new HttpError(503, "Configure a integração GitHub no servidor.");
  return "https://api.github.com/repos/" + owner + "/" + repo + "/contents/content/catalog.json";
}
function headers() {
  return { Authorization: "Bearer " + process.env.GITHUB_TOKEN, Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28", "Content-Type": "application/json" };
}
export async function readGithubCatalog() {
  const response = await fetch(endpoint() + "?ref=" + encodeURIComponent(process.env.GITHUB_BRANCH || "main"), { headers: headers(), cache: "no-store", signal: AbortSignal.timeout(10000) });
  if (!response.ok) throw new HttpError(502, "Não foi possível ler o catálogo no GitHub.");
  const value: unknown = await response.json();
  if (typeof value !== "object" || value === null || !("content" in value) || !("sha" in value) || typeof value.content !== "string" || typeof value.sha !== "string")
    throw new HttpError(502, "Resposta inesperada do GitHub.");
  return { catalog: catalogSchema.parse(JSON.parse(Buffer.from(value.content, "base64").toString("utf8"))), sha: value.sha };
}
export async function writeGithubCatalog(catalog: Catalog, sha: string) {
  const response = await fetch(endpoint(), {
    method: "PUT", headers: headers(), cache: "no-store", signal: AbortSignal.timeout(15000),
    body: JSON.stringify({ message: "content: atualizar catálogo pelo painel", content: Buffer.from(JSON.stringify(catalog, null, 2) + "\n").toString("base64"), sha, branch: process.env.GITHUB_BRANCH || "main" })
  });
  if ([409, 422].includes(response.status)) throw new HttpError(409, "O catálogo mudou desde a abertura. Copie suas alterações antes de recarregar e tentar novamente.");
  if (!response.ok) throw new HttpError(502, "O GitHub não confirmou o salvamento. Recarregue o catálogo antes de tentar novamente.");
  const value: unknown = await response.json();
  if (typeof value !== "object" || value === null || !("content" in value) || typeof value.content !== "object" || value.content === null || !("sha" in value.content) || typeof value.content.sha !== "string") throw new HttpError(502, "Confirmação incompleta. Recarregue o catálogo para verificar.");
  return value.content.sha;
}
