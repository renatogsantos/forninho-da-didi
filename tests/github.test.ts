import { test } from "node:test";
import assert from "node:assert/strict";
import raw from "@/content/catalog.json";
import { catalogSchema } from "@/lib/catalog-schema";
import { readGithubCatalog, writeGithubCatalog } from "@/lib/github";
import { HttpError, readJson, requireOrigin } from "@/lib/http";

test("contratos HTTP e concorrência GitHub com transporte simulado", async () => {
  const originalFetch = globalThis.fetch;
  const old = { token: process.env.GITHUB_TOKEN, owner: process.env.GITHUB_OWNER, repo: process.env.GITHUB_REPO, branch: process.env.GITHUB_BRANCH, site: process.env.SITE_URL };
  process.env.GITHUB_TOKEN = "test-only-not-real";
  process.env.GITHUB_OWNER = "fixture-owner";
  process.env.GITHUB_REPO = "fixture-repo";
  process.env.GITHUB_BRANCH = "main";
  process.env.SITE_URL = "https://fixture.example";
  try {
    assert.throws(() => requireOrigin(new Request("https://fixture.example/api", { headers: { origin: "https://evil.example" } })), /Origem/);
    assert.doesNotThrow(() => requireOrigin(new Request("https://fixture.example/api", { headers: { origin: "https://fixture.example" } })));
    await assert.rejects(readJson(new Request("http://localhost", { method: "POST", body: "not-json" })), /JSON/);
    await assert.rejects(readJson(new Request("http://localhost", { method: "POST", body: "too-large" }), 2), /grande/);
    let captured: RequestInit | undefined;
    let target = "";
    globalThis.fetch = async (input, init) => {
      target = String(input); captured = init;
      return Response.json({ sha: "a".repeat(40), content: Buffer.from(JSON.stringify(raw)).toString("base64") });
    };
    const remote = await readGithubCatalog();
    assert.equal(remote.sha, "a".repeat(40));
    assert.equal(remote.catalog.settings.name, "Forninho da Didi");
    assert.match(target, /fixture-owner\/fixture-repo\/contents\/content\/catalog.json\?ref=main$/);
    assert.equal(captured?.cache, "no-store");
    globalThis.fetch = async (_input, init) => { captured = init; return Response.json({ content: { sha: "b".repeat(40) } }); };
    const sha = await writeGithubCatalog(catalogSchema.parse(raw), "a".repeat(40));
    assert.equal(sha, "b".repeat(40));
    const body = JSON.parse(String(captured?.body)) as { sha: string; content: string; branch: string };
    assert.equal(body.sha, "a".repeat(40));
    assert.equal(body.branch, "main");
    assert(!Buffer.from(body.content, "base64").toString("utf8").includes("test-only-not-real"));
    globalThis.fetch = async () => Response.json({}, { status: 409 });
    await assert.rejects(writeGithubCatalog(catalogSchema.parse(raw), "a".repeat(40)), (error: unknown) => error instanceof HttpError && error.status === 409);
    globalThis.fetch = async () => Response.json({}, { status: 403 });
    await assert.rejects(writeGithubCatalog(catalogSchema.parse(raw), "a".repeat(40)), /não confirmou/);
  } finally {
    globalThis.fetch = originalFetch;
    for (const [key, value] of Object.entries({ GITHUB_TOKEN: old.token, GITHUB_OWNER: old.owner, GITHUB_REPO: old.repo, GITHUB_BRANCH: old.branch, SITE_URL: old.site })) {
      if (value === undefined) delete process.env[key]; else process.env[key] = value;
    }
  }
});
