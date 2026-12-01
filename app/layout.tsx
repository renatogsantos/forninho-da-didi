import type { Metadata } from "next";
import "@/app/globals.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { default: "Forninho da Didi • Feito com carinho", template: "%s | Forninho da Didi" },
  description: "Empadas salgadas, doces e combos. Explore o cardápio do Forninho da Didi e combine sua encomenda pelo WhatsApp."
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="pt-BR"><body>{children}</body></html>;
}
