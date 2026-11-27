import Link from "next/link";
import { CountChart } from "@/components/charts";
import { Badge, Card, LinkButton, PageHeader } from "@/components/ui";
import { prisma } from "@/lib/prisma";
import { classifyRespondents, type PlaceCount } from "@/lib/respondent-places";
import { countsByDay, submissionWhere } from "@/lib/report";
import { can } from "@/lib/access";
import { requirePermission } from "@/lib/session";
import { formatDate, statusLabel } from "@/lib/labels";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ dari?: string; sampai?: string }>;
}) {
  const user = await requirePermission("menu.dashboard");
  const canFill = await can(user.role, "submissions.fill");
  const ownOnly = !(await can(user.role, "submissions.read.all"));
  const filters = await searchParams;
  const from = dateParam(filters.dari);
  const to = dateParam(filters.sampai);
  const ranged = Boolean(from || to);
  const where = submissionWhere({
    userId: ownOnly ? user.id : undefined,
    from,
    to,
  });
  const since = new Date();
  since.setDate(since.getDate() - 30);

  const [products, questions, users, submissions, recent, trend, places, activeProducts] = await Promise.all([
    prisma.product.count({ where: { deletedAt: null } }),
    prisma.question.count({ where: { deletedAt: null } }),
    prisma.user.count({ where: { deletedAt: null } }),
    prisma.feedbackSubmission.count({ where }),
    prisma.feedbackSubmission.findMany({
      where,
      include: { product: true },
      orderBy: { submissionDate: "desc" },
      take: 6,
    }),
    ranged
      ? Promise.resolve([])
      : prisma.feedbackSubmission.findMany({
          where: { ...(ownOnly ? { submittedByUserId: user.id } : {}), createdAt: { gte: since } },
          select: { createdAt: true },
        }),
    prisma.feedbackSubmission.findMany({
      where,
      select: { respondentCountry: true, respondentCity: true, submissionMethod: true, submissionDate: true },
    }),
    prisma.product.findMany({
      where: { deletedAt: null, isActive: true },
      select: { code: true, _count: { select: { submissions: { where } } } },
      orderBy: { code: "asc" },
    }),
  ]);
  const location = classifyRespondents(places.map((item) => ({ country: item.respondentCountry, city: item.respondentCity })));
  const direct = places.filter((item) => item.submissionMethod === "direct_customer").length;
  const interview = places.filter((item) => item.submissionMethod === "sales_interview").length;
  const productFeedback = activeProducts
    .map((product) => ({ name: product.code, jumlah: product._count.submissions }))
    .filter((item) => item.jumlah > 0)
    .sort((a, b) => b.jumlah - a.jumlah || a.name.localeCompare(b.name, "id"));

  const stats = [
    ["Feedback", submissions],
    ["Produk", products],
    ["Responden", users],
    ["Pertanyaan", questions],
  ];

  return (
    <div>
      <PageHeader
        title="Dashboard"
        description={ranged ? "Angka feedback mengikuti rentang tanggal yang dipilih." : "Ringkasan pengumpulan feedback produk."}
        action={canFill ? <LinkButton href="/">Feedback Form</LinkButton> : null}
      />
      <form className="mb-4 flex flex-wrap items-end gap-2">
        <label className="block text-xs text-[#8aa0b8]">
          Dari tanggal
          <input type="date" name="dari" defaultValue={from ?? ""} className="mt-1 block h-10 rounded-lg border border-[#d9e2ef] bg-white px-3 text-sm text-[#12306c] outline-none focus:border-[#1e4e9c]" />
        </label>
        <label className="block text-xs text-[#8aa0b8]">
          Sampai tanggal
          <input type="date" name="sampai" defaultValue={to ?? ""} className="mt-1 block h-10 rounded-lg border border-[#d9e2ef] bg-white px-3 text-sm text-[#12306c] outline-none focus:border-[#1e4e9c]" />
        </label>
        <button className="h-10 rounded-lg bg-[#1e4e9c] px-3 text-sm font-medium text-white hover:bg-[#183f80]">Terapkan</button>
        {ranged ? (
          <Link href="/dasbor" suppressHydrationWarning className="inline-flex h-10 items-center rounded-lg border border-[#d9e2ef] bg-white px-3 text-sm font-medium text-[#12306c] hover:bg-[#f7f9fd]">
            Semua data
          </Link>
        ) : null}
      </form>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map(([label, value]) => (
          <Card key={String(label)} className="px-4 py-3">
            <p className="text-sm text-[#8aa0b8]">{label}</p>
            <p className="text-2xl font-semibold">{value}</p>
          </Card>
        ))}
      </div>
      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <PlaceCard title="Negara" total={`${location.countryTotal} negara`} rows={location.countries} empty="Belum ada data negara." />
        <PlaceCard title="Kota" total={`${location.cityTotal} kota`} rows={location.cities} empty="Belum ada data kota." />
        <PlaceCard
          title="Cara pengisian"
          total={`${direct + interview} feedback`}
          rows={[
            { name: "Langsung", jumlah: direct },
            { name: "Wawancara sales", jumlah: interview },
          ]}
          empty="Belum ada feedback."
        />
      </div>
      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Card className="p-4">
          <h2 className="mb-3 font-medium">{ranged ? "Feedback pada rentang tanggal" : "Feedback 30 hari terakhir"}</h2>
          <CountChart data={countsByDay(ranged ? places.map((item) => item.submissionDate) : trend.map((item) => item.createdAt))} />
        </Card>
        <Card className="p-4">
          <h2 className="mb-3 font-medium">Feedback terbaru</h2>
          <div className="space-y-2">
            {recent.length === 0 ? <p className="text-sm text-[#8aa0b8]">{ranged ? "Belum ada feedback pada rentang ini." : "Belum ada jawaban."}</p> : null}
            {recent.map((item) => (
              <Link key={item.id} href={`/jawaban/${item.id}`} className="flex items-center justify-between rounded-md px-2 py-2 hover:bg-[#f7f9fd]">
                <span>
                  <span className="block text-sm font-medium">{item.submissionCode}</span>
                  <span className="text-xs text-[#8aa0b8]">
                    {item.product.code} · {item.respondentOrganization || item.respondentName || "Tanpa nama"} · {formatDate(item.submissionDate)}
                  </span>
                </span>
                <Badge tone={item.status === "reviewed" ? "good" : item.status === "draft" ? "warn" : "neutral"}>
                  {statusLabel[item.status]}
                </Badge>
              </Link>
            ))}
          </div>
        </Card>
      </div>
      <div className="mt-6">
        <PlaceCard
          title="Feedback per produk"
          total={`${productFeedback.reduce((sum, item) => sum + item.jumlah, 0)} feedback`}
          rows={productFeedback}
          empty="Belum ada feedback pada produk aktif."
        />
      </div>
    </div>
  );
}

function dateParam(value?: string) {
  return value && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : undefined;
}

function PlaceCard({ title, total, rows, empty }: { title: string; total: string; rows: PlaceCount[]; empty: string }) {
  return (
    <Card className="p-4">
      <div className="mb-3 flex items-end justify-between gap-3">
        <h2 className="font-medium">{title}</h2>
        <p className="text-sm text-[#8aa0b8]">{total}</p>
      </div>
      {rows.length === 0 ? <p className="text-sm text-[#8aa0b8]">{empty}</p> : null}
      <ul className="max-h-72 space-y-1 overflow-y-auto">
        {rows.map((item) => (
          <li key={item.name} className="flex items-center justify-between gap-3 border-t border-[#eef3f8] py-2 text-sm first:border-0">
            <span className="min-w-0 truncate">{item.name}</span>
            <span className="font-medium tabular-nums">{item.jumlah}</span>
          </li>
        ))}
      </ul>
    </Card>
  );
}
