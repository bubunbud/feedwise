import { notFound } from "next/navigation";
import { ArchiveProductButton } from "@/components/archive-product-button";
import { ProductForm } from "@/components/product-form";
import { LinkButton, PageHeader } from "@/components/ui";
import { prisma } from "@/lib/prisma";
import { can } from "@/lib/access";
import { requireUser } from "@/lib/session";

export default async function ProductDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();
  const product = await prisma.product.findFirst({ where: { id, deletedAt: null } });
  if (!product) notFound();
  const writable = await can(user.role, "products.write");

  return (
    <div>
      <PageHeader
        title={product.name}
        description={product.code}
        action={
          <div className="flex gap-2">
            <LinkButton href={`/produk/${product.id}/pertanyaan`}>Atur pertanyaan</LinkButton>
            <LinkButton href={`/produk/${product.id}/pratinjau`}>Pratinjau</LinkButton>
          </div>
        }
      />
      {product.imageUrl ? (
        <img src={`/api/berkas/produk/${product.id}`} alt="" className="mb-4 h-32 rounded-xl border border-[#e6eef8] bg-white object-contain" />
      ) : null}
      {writable ? (
        <>
          <ProductForm id={product.id} product={product} />
          <ArchiveProductButton id={product.id} code={product.code} name={product.name} />
        </>
      ) : (
        <p className="max-w-2xl text-sm text-[#5c6b84]">{product.description}</p>
      )}
    </div>
  );
}
