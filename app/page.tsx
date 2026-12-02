import { getCatalog } from "@/lib/store";
import Shop from "@/components/Shop";
import "./shop.css";

export const dynamic = "force-dynamic";

export default async function Home() {
  const catalog = await getCatalog();
  return <Shop catalog={catalog} />;
}
