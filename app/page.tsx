import { getCatalog } from "@/lib/catalog";
import Storefront from "@/app/components/Storefront";
export const dynamic = "force-dynamic";
export default async function Home() {
  return <Storefront catalog={await getCatalog()} />;
}
