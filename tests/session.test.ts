import { test } from "node:test";
import assert from "node:assert/strict";
import { createSession, credentialsReady, validPassword, verifySession } from "@/lib/session";
test("sessão exige configuração, valida assinatura e expira", () => {
  const originalPassword = process.env.ADMIN_PASSWORD;
  const originalSecret = process.env.SESSION_SECRET;
  try {
    delete process.env.ADMIN_PASSWORD; delete process.env.SESSION_SECRET;
    assert.equal(credentialsReady(), false);
    assert.equal(verifySession("malformed"), false);
    assert.throws(() => createSession());
    process.env.ADMIN_PASSWORD = "test-only-password-very-long";
    process.env.SESSION_SECRET = "test-only-session-secret-at-least-32-characters";
    assert.equal(validPassword("wrong"), false);
    assert.equal(validPassword(process.env.ADMIN_PASSWORD), true);
    const now = Date.now();
    const token = createSession(now);
    assert(verifySession(token, now));
    assert(!verifySession(token + "a", now));
    assert(!verifySession(token.replace(/.$/, token.endsWith("a") ? "b" : "a"), now));
    assert(!verifySession(token, now - 1));
    assert(!verifySession(token, now + 28800000));
    assert(!verifySession(undefined, now));
  } finally {
    if (originalPassword === undefined) delete process.env.ADMIN_PASSWORD; else process.env.ADMIN_PASSWORD = originalPassword;
    if (originalSecret === undefined) delete process.env.SESSION_SECRET; else process.env.SESSION_SECRET = originalSecret;
  }
});
