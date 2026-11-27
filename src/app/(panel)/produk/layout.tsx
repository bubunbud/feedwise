import { requirePermission } from "@/lib/session";

export default async function ProductsLayout({ children }: { children: React.ReactNode }) {
  await requirePermission("menu.products");
  return children;
}
