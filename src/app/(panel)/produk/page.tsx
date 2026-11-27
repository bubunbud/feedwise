import Link from "next/link";
import { Badge, LinkButton, PageHeader } from "@/components/ui";
import { prisma } from "@/lib/prisma";
import { can } from "@/lib/access";
import { requireUser } from "@/lib/session";

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; kategori?: string; status?: string }>;
}) {
  const user = await requireUser();
  const writable = await can(user.role, "products.write");
  const filters = await searchParams;
  const query = (filters.q ?? "").trim();
  const category = (filters.kategori ?? "").trim();
  const active = filters.status === "aktif" ? true : filters.status === "nonaktif" ? false : undefined;
  const [categories, products] = await Promise.all([
    prisma.product.findMany({
      where: { deletedAt: null },
      select: { category: true },
      distinct: ["category"],
      orderBy: { category: "asc" },
    }),
    prisma.product.findMany({
      where: {
        deletedAt: null,
        ...(category ? { category } : {}),
        ...(active === undefined ? {} : { isActive: active }),
        ...(query
          ? {
              OR: [
                { code: { contains: query, mode: "insensitive" } },
                { name: { contains: query, mode: "insensitive" } },
                { category: { contains: query, mode: "insensitive" } },
              ],
            }
          : {}),
      },
      include: { _count: { select: { questions: true, submissions: true } } },
      orderBy: { name: "asc" },
    }),
  ]);
  const filtered = Boolean(query || category || active !== undefined);
  return (
    <div>
      <PageHeader
        title="Produk"
        description="Setiap produk punya daftar pertanyaan sendiri, diambil dari bank."
        action={writable ? <LinkButton href="/produk/baru" variant="primary">Produk baru</LinkButton> : null}
      />
      <form className="mb-4 grid gap-2 md:grid-cols-4">
        <input
          name="q"
          defaultValue={query}
          placeholder="Kode, nama, atau kategori"
          className="rounded-lg border border-[#d9e2ef] bg-white px-3 py-2 text-sm text-[#12306c] outline-none focus:border-[#1e4e9c]"
        />
        <select name="kategori" defaultValue={category} className="rounded-lg border border-[#d9e2ef] bg-white px-3 py-2 text-sm text-[#12306c] outline-none focus:border-[#1e4e9c]">
          <option value="">Semua kategori</option>
          {categories.map((item) => (
            <option key={item.category}>{item.category}</option>
          ))}
        </select>
        <select name="status" defaultValue={active === undefined ? "" : active ? "aktif" : "nonaktif"} className="rounded-lg border border-[#d9e2ef] bg-white px-3 py-2 text-sm text-[#12306c] outline-none focus:border-[#1e4e9c]">
          <option value="">Semua status</option>
          <option value="aktif">Aktif</option>
          <option value="nonaktif">Nonaktif</option>
        </select>
        <button className="h-10 rounded-lg border border-[#d9e2ef] bg-white text-sm font-medium text-[#12306c] hover:bg-[#f7f9fd]">Terapkan</button>
      </form>
      <div className="grid gap-3">
        {products.length === 0 ? (
          <p className="text-sm text-[#8aa0b8]">{filtered ? "Tidak ada produk yang cocok." : "Belum ada produk."}</p>
        ) : null}
        {products.map((product) => (
          <article key={product.id} className="rounded-2xl border border-[#e6eef8] bg-white p-4 shadow-[0_8px_24px_rgba(18,48,108,0.06)]">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="font-medium">{product.code}</h2>
                  <Badge tone={product.isActive ? "good" : "warn"}>{product.isActive ? "Aktif" : "Nonaktif"}</Badge>
                </div>
                <p className="text-sm text-[#5c6b84]">{product.name}</p>
                <p className="text-xs text-[#8aa0b8]">
                  {product.category} · {product._count.questions} pertanyaan · {product._count.submissions} jawaban
                </p>
              </div>
              <div className="flex flex-wrap gap-2 text-sm">
                <Link suppressHydrationWarning className="rounded-lg px-2 py-1 text-[#1e4e9c] hover:bg-[#f7f9fd]" href={`/produk/${product.id}`}>
                  Detail
                </Link>
                {writable ? (
                  <Link suppressHydrationWarning className="rounded-lg px-2 py-1 text-[#1e4e9c] hover:bg-[#f7f9fd]" href={`/produk/${product.id}/pertanyaan`}>
                    Atur pertanyaan
                  </Link>
                ) : null}
                <Link suppressHydrationWarning className="rounded-lg px-2 py-1 text-[#1e4e9c] hover:bg-[#f7f9fd]" href={`/f/${product.code}`}>
                  Tautan publik
                </Link>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
