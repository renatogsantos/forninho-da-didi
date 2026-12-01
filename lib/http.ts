import { cookies } from "next/headers";
import { SESSION_COOKIE, verifySession } from "@/lib/session";

export class HttpError extends Error {
  constructor(public status: number, message: string) { super(message); }
}
export async function requireAdmin() {
  if (!verifySession((await cookies()).get(SESSION_COOKIE)?.value)) throw new HttpError(401, "Entre no painel para continuar.");
}
export function requireOrigin(request: Request) {
  const expected = new URL(process.env.SITE_URL || request.url).origin;
  if (request.headers.get("origin") !== expected) throw new HttpError(403, "Origem não autorizada.");
}
export async function readJson(request: Request, limit = 200000): Promise<unknown> {
  const reader = request.body?.getReader();
  if (!reader) throw new HttpError(400, "Conteúdo ausente.");
  let total = 0;
  const chunks: Uint8Array[] = [];
  while (true) {
    const chunk = await reader.read();
    if (chunk.done) break;
    total += chunk.value.byteLength;
    if (total > limit) { await reader.cancel(); throw new HttpError(413, "Conteúdo muito grande."); }
    chunks.push(chunk.value);
  }
  try { return JSON.parse(Buffer.concat(chunks).toString("utf8")); }
  catch { throw new HttpError(400, "JSON inválido."); }
}
export function failure(error: unknown) {
  const status = error instanceof HttpError ? error.status : 500;
  return Response.json({ error: error instanceof HttpError ? error.message : "Não foi possível concluir. Tente novamente." }, { status, headers: { "Cache-Control": "no-store" } });
}
