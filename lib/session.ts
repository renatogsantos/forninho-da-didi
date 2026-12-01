import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

export const SESSION_COOKIE = "didi-session";
export function credentialsReady() {
  return (process.env.ADMIN_PASSWORD?.length ?? 0) >= 16 && (process.env.SESSION_SECRET?.length ?? 0) >= 32;
}
function sign(value: string) {
  return createHmac("sha256", process.env.SESSION_SECRET ?? "").update(value).digest("hex");
}
export function validPassword(value: string) {
  if (!credentialsReady()) return false;
  const salt = process.env.SESSION_SECRET!;
  return timingSafeEqual(scryptSync(value, salt, 64), scryptSync(process.env.ADMIN_PASSWORD!, salt, 64));
}
export function createSession(now = Date.now()) {
  if (!credentialsReady()) throw new Error("Painel não configurado");
  const value = now + "." + randomBytes(24).toString("hex");
  return value + "." + sign(value);
}
export function verifySession(token: string | undefined, now = Date.now()) {
  if (!credentialsReady() || !token) return false;
  const parts = token.split(".");
  if (parts.length !== 3 || !/^\d{13}$/.test(parts[0]) || !/^[a-f0-9]{48}$/.test(parts[1]) || !/^[a-f0-9]{64}$/.test(parts[2])) return false;
  const age = now - Number(parts[0]);
  if (age < 0 || age >= 8 * 60 * 60 * 1000) return false;
  return timingSafeEqual(Buffer.from(parts[2], "hex"), Buffer.from(sign(parts[0] + "." + parts[1]), "hex"));
}
