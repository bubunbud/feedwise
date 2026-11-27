import { ProductForm } from "@/components/product-form";
import { PageHeader } from "@/components/ui";
import { requirePermission } from "@/lib/session";

export default async function NewProductPage() {
  await requirePermission("products.write");
  return (
    <div>
      <PageHeader title="Produk baru" />
      <ProductForm />
    </div>
  );
}
