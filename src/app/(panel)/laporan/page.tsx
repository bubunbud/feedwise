import Link from "next/link";
import { RatingChart, CountChart, CityChart } from "@/components/charts";
import { ExecutiveSummaryView } from "@/components/executive-summary";
import { SalesTracker } from "@/components/sales-tracker";
import { Card, PageHeader } from "@/components/ui";
import { cityName, executiveSummary } from "@/lib/executive";
import { statusLabel } from "@/lib/labels";
import { prisma } from "@/lib/prisma";
import { countsByDay, loadSubmissions, ratingAverages, reportByCity } from "@/lib/report";
import { ProductInsightsView } from "@/components/product-insights";
import { productInsights } from "@/lib/product-insights";
import { interestFilters, salesTrackerRows } from "@/lib/sales-tracker";
import { can } from "@/lib/access";
import { requirePermission } from "@/lib/session";

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ produk?: string; dari?: string; sampai?: string; status?: string; kota?: string; tampilan?: string; minat?: string }>;
}) {
  const user = await requirePermission("reports.read");
  const filters = await searchParams;
  const view = filters.tampilan === "rincian" ? "rincian" : filters.tampilan === "tindak" ? "tindak" : filters.tampilan === "wawasan" ? "wawasan" : "ringkasan";
  const selectedInterest = interestFilters.some((item) => item.value === filters.minat) ? filters.minat ?? "" : "";
  const products = await prisma.product.findMany({ where: { deletedAt: null }, orderBy: { code: "asc" } });
  const submissions = await loadSubmissions({
    productId: filters.produk,
    from: filters.dari,
    to: filters.sampai,
    status: filters.status,
    userId: (await can(user.role, "submissions.read.all")) ? undefined : user.id,
  });
  const finished = filters.status ? submissions : submissions.filter((item) => item.status !== "draft");
  const ratingRows = finished.flatMap((item) =>
    item.answers.map((answer) => ({
      questionText: answer.question.questionText,
      answerNumber: answer.answerNumber ? Number(answer.answerNumber) : null,
      isNa: answer.isNa,
      type: answer.question.type,
    })),
  );
  const ratings = ratingRows.filter((row) => row.type === "rating" && !row.isNa && row.answerNumber != null);
  const average = ratings.length ? Math.round((ratings.reduce((sum, row) => sum + (row.answerNumber ?? 0), 0) / ratings.length) * 10) / 10 : null;
  const satisfied = ratings.length ? Math.round((ratings.filter((row) => (row.answerNumber ?? 0) >= 4).length / ratings.length) * 100) : null;
  const orgs = new Set(finished.map((item) => item.respondentOrganization).filter(Boolean));
  const cities = reportByCity(finished);
  const cityOptions = [...new Set(finished.map((item) => cityName(item.respondentCity)))].sort((a, b) => a.localeCompare(b, "id"));
  const selectedCity = filters.kota && cityOptions.includes(filters.kota) ? filters.kota : "";
  const scoped = selectedCity ? finished.filter((item) => cityName(item.respondentCity) === selectedCity) : finished;
  const summary = executiveSummary(scoped);
  const selectedProduct = products.find((product) => product.id === filters.produk);
  if (selectedProduct) summary.headline = selectedProduct.code.replace("-", " ");
  const query = new URLSearchParams();
  if (filters.produk) query.set("produk", filters.produk);
  if (filters.dari) query.set("dari", filters.dari);
  if (filters.sampai) query.set("sampai", filters.sampai);
  if (filters.status) query.set("status", filters.status);
  const summaryQuery = new URLSearchParams(query);
  const detailQuery = new URLSearchParams(query);
  const trackerQuery = new URLSearchParams(query);
  const insightQuery = new URLSearchParams(query);
  detailQuery.set("tampilan", "rincian");
  trackerQuery.set("tampilan", "tindak");
  insightQuery.set("tampilan", "wawasan");
  if (selectedCity) summaryQuery.set("kota", selectedCity);
  if (selectedInterest) trackerQuery.set("minat", selectedInterest);
  const trackerExport = new URLSearchParams(query);
  trackerExport.set("jenis", "tindak-lanjut");
  if (selectedInterest) trackerExport.set("minat", selectedInterest);
  const trackerRows = salesTrackerRows(finished, selectedInterest);
  const insights = productInsights(finished);

  return (
    <div>
      <PageHeader
        title="Laporan"
        description={
          view === "tindak"
            ? "Daftar tindak lanjut untuk tim sales. Diambil dari feedback yang sudah komplit atau ditinjau."
            : view === "wawasan"
              ? "Evaluasi teknis dan sinyal pasar untuk tim produk serta pemasaran. Angka dari feedback yang sudah komplit atau ditinjau."
              : view === "ringkasan"
                ? "Ringkasan untuk manajemen. Angka dihitung dari feedback yang sudah komplit atau ditinjau."
                : "Angka dihitung dari feedback yang sudah komplit atau ditinjau. N/A tidak masuk rata-rata."
        }
        action={
          <a className="inline-flex h-10 items-center rounded-lg border border-[#d9e2ef] bg-white px-3 text-sm font-medium text-[#12306c] hover:bg-[#f7f9fd]" href={`/api/ekspor?${query.toString()}`}>
            Unduh Excel
          </a>
        }
      />
      <form className="mb-4 grid gap-2 md:grid-cols-5">
        {view !== "ringkasan" ? <input type="hidden" name="tampilan" value={view} /> : null}
        {view === "tindak" && selectedInterest ? <input type="hidden" name="minat" value={selectedInterest} /> : null}
        {view === "ringkasan" && selectedCity ? <input type="hidden" name="kota" value={selectedCity} /> : null}
        <select name="produk" defaultValue={filters.produk ?? ""} className="rounded-lg border border-[#d9e2ef] bg-white px-3 py-2 text-sm text-[#12306c] outline-none focus:border-[#1e4e9c]">
          <option value="">Semua produk</option>
          {products.map((product) => (
            <option key={product.id} value={product.id}>
              {product.code}
            </option>
          ))}
        </select>
        <input type="date" name="dari" defaultValue={filters.dari} className="rounded-lg border border-[#d9e2ef] bg-white px-3 py-2 text-sm text-[#12306c] outline-none focus:border-[#1e4e9c]" />
        <input type="date" name="sampai" defaultValue={filters.sampai} className="rounded-lg border border-[#d9e2ef] bg-white px-3 py-2 text-sm text-[#12306c] outline-none focus:border-[#1e4e9c]" />
        <select name="status" defaultValue={filters.status ?? ""} className="rounded-lg border border-[#d9e2ef] bg-white px-3 py-2 text-sm text-[#12306c] outline-none focus:border-[#1e4e9c]">
          <option value="">Selain draf</option>
          <option value="submitted">{statusLabel.submitted}</option>
          <option value="reviewed">{statusLabel.reviewed}</option>
          <option value="draft">{statusLabel.draft}</option>
        </select>
        <button className="h-10 rounded-lg bg-[#1e4e9c] text-sm font-medium text-white hover:bg-[#183f80]">Terapkan</button>
      </form>
      <div className="mb-4 flex flex-wrap gap-2">
        <Link href={summaryQuery.size ? `/laporan?${summaryQuery}` : "/laporan"} className={tabClass(view === "ringkasan")}>
          Ringkasan eksekutif
        </Link>
        <Link href={`/laporan?${trackerQuery}`} className={tabClass(view === "tindak")}>
          Tindak lanjut sales
        </Link>
        <Link href={`/laporan?${insightQuery}`} className={tabClass(view === "wawasan")}>
          Produk & pasar
        </Link>
        <Link href={`/laporan?${detailQuery}`} className={tabClass(view === "rincian")}>
          Rincian
        </Link>
      </div>
      {view === "ringkasan" ? (
        <ExecutiveSummaryView
          summary={summary}
          cities={cityOptions}
          city={selectedCity}
          hidden={[
            ["produk", filters.produk],
            ["dari", filters.dari],
            ["sampai", filters.sampai],
            ["status", filters.status],
          ]
            .filter((entry): entry is [string, string] => Boolean(entry[1]))
            .map(([name, value]) => ({ name, value }))}
        />
      ) : view === "tindak" ? (
        <SalesTracker
          rows={trackerRows}
          interest={selectedInterest}
          exportHref={`/api/ekspor?${trackerExport}`}
          hidden={[
            ["produk", filters.produk],
            ["dari", filters.dari],
            ["sampai", filters.sampai],
            ["status", filters.status],
          ]
            .filter((entry): entry is [string, string] => Boolean(entry[1]))
            .map(([name, value]) => ({ name, value }))}
        />
      ) : view === "wawasan" ? (
        <ProductInsightsView insights={insights} />
      ) : (
        <>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ["Feedback", String(finished.length)],
          ["Rata-rata rating", average == null ? "—" : String(average)],
          ["Nilai 4 atau 5", satisfied == null ? "—" : `${satisfied}%`],
          ["Organisasi", String(orgs.size)],
        ].map(([label, value]) => (
          <Card key={label} className="px-4 py-3">
            <p className="text-sm text-[#8aa0b8]">{label}</p>
            <p className="text-2xl font-semibold">{value}</p>
          </Card>
        ))}
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card className="p-4">
          <h2 className="mb-3 font-medium">Rata-rata per pertanyaan rating</h2>
          <RatingChart data={ratingAverages(ratingRows)} />
        </Card>
        <Card className="p-4">
          <h2 className="mb-3 font-medium">Jumlah feedback per tanggal</h2>
          <CountChart data={countsByDay(finished.map((item) => item.submissionDate))} />
        </Card>
      </div>
      <Card className="mt-4 p-4">
        <h2 className="font-medium">Laporan per kota</h2>
        <p className="mt-1 text-sm text-[#5c6b84]">Feedback dikelompokkan menurut kota responden. Feedback tanpa kota masuk ke Tanpa kota.</p>
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <CityChart data={cities.map((city) => ({ name: city.name, jumlah: city.jumlah }))} />
          <div className="overflow-hidden rounded-xl border border-[#e6eef8]">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#f7f9fd] text-[#8aa0b8]">
                <tr>
                  <th className="px-3 py-2 font-medium">Kota</th>
                  <th className="px-3 py-2 font-medium">Feedback</th>
                  <th className="px-3 py-2 font-medium">Rata-rata</th>
                  <th className="px-3 py-2 font-medium">Organisasi</th>
                </tr>
              </thead>
              <tbody>
                {cities.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-3 py-6 text-[#8aa0b8]">
                      Belum ada kota pada filter ini.
                    </td>
                  </tr>
                ) : (
                  cities.map((city) => (
                    <tr key={city.name} className="border-t border-[#eef3f8]">
                      <td className="px-3 py-2">{city.name}</td>
                      <td className="px-3 py-2">{city.jumlah}</td>
                      <td className="px-3 py-2">{city.rata == null ? "—" : city.rata}</td>
                      <td className="px-3 py-2">{city.organisasi}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </Card>
        </>
      )}
    </div>
  );
}

function tabClass(active: boolean) {
  return active
    ? "inline-flex h-10 items-center rounded-lg bg-[#e7f1fd] px-3 text-sm font-medium text-[#1e4e9c]"
    : "inline-flex h-10 items-center rounded-lg px-3 text-sm text-[#5c6b84] hover:bg-[#f7f9fd]";
}
