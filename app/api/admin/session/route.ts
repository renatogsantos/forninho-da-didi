import { cookies } from "next/headers";
import { z } from "zod";
import { createSession, credentialsReady, SESSION_COOKIE, validPassword } from "@/lib/session";
import { failure, HttpError, readJson, requireOrigin } from "@/lib/http";

export async function POST(request: Request) {
  try {
    requireOrigin(request);
    if (!credentialsReady()) throw new HttpError(503, "Configure ADMIN_PASSWORD e SESSION_SECRET no servidor.");
    const input = z.object({ password: z.string().min(1).max(200) }).safeParse(await readJson(request, 1024));
    if (!input.success || !validPassword(input.data.password)) throw new HttpError(401, "Senha incorreta.");
    (await cookies()).set(SESSION_COOKIE, createSession(), { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", path: "/", maxAge: 28800 });
    return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) { return failure(error); }
}
export async function DELETE(request: Request) {
  try {
    requireOrigin(request);
    (await cookies()).delete(SESSION_COOKIE);
    return Response.json({ ok: true });
  } catch (error) { return failure(error); }
}
