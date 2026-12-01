import { z } from "zod";
import { catalogSchema } from "@/lib/catalog-schema";
import { readGithubCatalog, writeGithubCatalog } from "@/lib/github";
import { failure, HttpError, readJson, requireAdmin, requireOrigin } from "@/lib/http";

export async function GET() {
  try {
    await requireAdmin();
    return Response.json(await readGithubCatalog(), { headers: { "Cache-Control": "no-store" } });
  } catch (error) { return failure(error); }
}
export async function PUT(request: Request) {
  try {
    await requireAdmin();
    requireOrigin(request);
    const input = z.object({ catalog: catalogSchema, sha: z.string().regex(/^[a-f0-9]{40}$/) }).strict().safeParse(await readJson(request));
    if (!input.success) throw new HttpError(400, input.error.issues.map(issue => issue.path.join(".") + ": " + issue.message).join("; ").slice(0, 800));
    const sha = await writeGithubCatalog(input.data.catalog, input.data.sha);
    return Response.json({ ok: true, sha }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) { return failure(error); }
}
