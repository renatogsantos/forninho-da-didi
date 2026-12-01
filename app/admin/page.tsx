import type { Metadata } from "next";
import { cookies } from "next/headers";
import { SESSION_COOKIE, verifySession } from "@/lib/session";
import AdminPanel from "@/app/components/AdminPanel";

export const metadata: Metadata = { title: "Painel", robots: { index: false, follow: false } };
export default async function AdminPage() {
  const authenticated = verifySession((await cookies()).get(SESSION_COOKIE)?.value);
  return <AdminPanel authenticated={authenticated} />;
}
