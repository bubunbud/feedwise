import Link from "next/link";
import { Badge, PageHeader } from "@/components/ui";
import { canResumeDraft, draftResumeHref, productAcceptsFeedback } from "@/lib/draft";
import { formatDate, methodLabel, statusLabel } from "@/lib/labels";
import { prisma } from "@/lib/prisma";
import { can } from "@/lib/access";
import { requireUser } from "@/lib/session";
import { submissionListWhere } from "@/lib/submission-list";

export default async function SubmissionsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; produk?: string }>;
}) {
  const user = await requireUser();
  const seesAll = await can(user.role, "submissions.read.all");
  const canFill = await can(user.role, "submissions.fill");
  const canReview = await can(user.role, "submissions.review");
  const filters = await searchParams;
  const products = await prisma.product.findMany({ where: { deletedAt: null }, orderBy: { code: "asc" } });
  const submissions = await prisma.feedbackSubmission.findMany({
    where: submissionListWhere({
      q: filters.q,
      status: filters.status,
      productId: filters.produk,
      userId: seesAll ? undefined : user.id,
    }),
    include: { product: true, submittedBy: true },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  const exportQuery = new URLSearchParams();
  if (filters.q) exportQuery.set("q", filters.q);
  if (filters.produk) exportQuery.set("produk", filters.produk);
  if (filters.status) exportQuery.set("status", filters.status);
  const exportHref = exportQuery.size ? `/api/jawaban/ekspor?${exportQuery}` : "/api/jawaban/ekspor";

  return (
    <div>
      <PageHeader
        title="List Feedback"
        description={seesAll ? "Seluruh feedback yang masuk." : "Feedback yang Anda kumpulkan."}
        action={
          <a
            className="inline-flex h-10 items-center rounded-lg border border-[#d9e2ef] bg-white px-3 text-sm font-medium text-[#12306c] hover:bg-[#f7f9fd]"
            href={exportHref}
            suppressHydrationWarning
          >
            Unduh Excel
          </a>
        }
      />
      <form className="mb-4 grid gap-2 md:grid-cols-4">
        <input name="q" defaultValue={filters.q} placeholder="Kode atau responden" className="rounded-lg border border-[#d9e2ef] bg-white px-3 py-2 text-sm text-[#12306c] outline-none focus:border-[#1e4e9c]" />
        <select name="produk" defaultValue={filters.produk ?? ""} className="rounded-lg border border-[#d9e2ef] bg-white px-3 py-2 text-sm text-[#12306c] outline-none focus:border-[#1e4e9c]">
          <option value="">Semua produk</option>
          {products.map((product) => (
            <option key={product.id} value={product.id}>
              {product.code}
            </option>
          ))}
        </select>
        <select name="status" defaultValue={filters.status ?? ""} className="rounded-lg border border-[#d9e2ef] bg-white px-3 py-2 text-sm text-[#12306c] outline-none focus:border-[#1e4e9c]">
          <option value="">Semua status</option>
          <option value="draft">{statusLabel.draft}</option>
          <option value="submitted">{statusLabel.submitted}</option>
          <option value="reviewed">{statusLabel.reviewed}</option>
        </select>
        <button className="h-10 rounded-lg border border-[#d9e2ef] bg-white text-sm font-medium text-[#12306c] hover:bg-[#f7f9fd]">Terapkan</button>
      </form>
      <div className="overflow-hidden rounded-2xl border border-[#e6eef8] bg-white shadow-[0_8px_24px_rgba(18,48,108,0.06)]">
        <table className="w-full text-left text-sm">
          <thead className="bg-[#f7f9fd] text-[#8aa0b8]">
            <tr>
              <th className="px-3 py-2 font-medium">Kode</th>
              <th className="px-3 py-2 font-medium">Produk</th>
              <th className="px-3 py-2 font-medium">Responden</th>
              <th className="px-3 py-2 font-medium">Tanggal</th>
              <th className="px-3 py-2 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {submissions.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-3 py-6 text-[#8aa0b8]">
                  Belum ada jawaban.
                </td>
              </tr>
            ) : null}
            {submissions.map((item) => (
              <tr key={item.id} className="border-t border-[#eef3f8]">
                <td className="px-3 py-2">
                  <Link href={`/jawaban/${item.id}`} className="font-medium text-[#1e4e9c]" suppressHydrationWarning>
                    {item.submissionCode}
                  </Link>
                  <span className="block text-xs text-[#8aa0b8]">{methodLabel[item.submissionMethod]}</span>
                </td>
                <td className="px-3 py-2">{item.product.code}</td>
                <td className="px-3 py-2">
                  {item.respondentOrganization || item.respondentName || "—"}
                  {seesAll && item.submittedBy ? (
                    <span className="block text-xs text-[#8aa0b8]">{item.submittedBy.name}</span>
                  ) : null}
                </td>
                <td className="px-3 py-2">{formatDate(item.submissionDate)}</td>
                <td className="px-3 py-2">
                  <Badge tone={item.status === "reviewed" ? "good" : item.status === "draft" ? "warn" : "neutral"}>
                    {statusLabel[item.status]}
                  </Badge>
                  {canResumeDraft({
                    status: item.status,
                    submittedByUserId: item.submittedByUserId,
                    userId: user.id,
                    canFill,
                    canReview,
                  }) && productAcceptsFeedback(item.product) ? (
                    <Link href={draftResumeHref(item.product.code, item.resumeToken)} className="mt-1 block text-xs font-medium text-[#1e4e9c] hover:underline" suppressHydrationWarning>
                      Lanjutkan pengisian
                    </Link>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
