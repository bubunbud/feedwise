import Link from "next/link";
import { interestFilters, type SalesTrackerRow } from "@/lib/sales-tracker";

const interestTone: Record<string, string> = {
  sangat_tertarik: "bg-[#fff1e8] text-[#9a3412]",
  tertarik: "bg-[#fff5db] text-[#8a5a00]",
  mungkin: "bg-[#f3f6fb] text-[#5c6b84]",
  tidak: "bg-[#f3f6fb] text-[#8aa0b8]",
};

const interestMark: Record<string, string> = {
  sangat_tertarik: "🔥",
  tertarik: "🟡",
  mungkin: "⚪",
  tidak: "⚪",
};

export function SalesTracker({
  rows,
  interest,
  hidden,
  exportHref,
}: {
  rows: SalesTrackerRow[];
  interest: string;
  hidden: { name: string; value: string }[];
  exportHref: string;
}) {
  return (
    <section className="rounded-2xl border border-[#e6eef8] bg-white p-4 shadow-[0_8px_24px_rgba(18,48,108,0.06)] sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#eef3f8] pb-4">
        <h2 className="text-sm font-semibold tracking-wide text-[#12306c] sm:text-base">SALES PIPELINE &amp; FOLLOW-UP TRACKER</h2>
        <div className="flex flex-wrap items-center gap-2">
          <form className="flex items-center gap-2" action="/laporan">
            {hidden.map((field) => (
              <input key={field.name} type="hidden" name={field.name} value={field.value} />
            ))}
            <input type="hidden" name="tampilan" value="tindak" />
            <label className="text-xs font-medium text-[#5c6b84]" htmlFor="minat">
              Filter
            </label>
            <select
              id="minat"
              name="minat"
              defaultValue={interest}
              className="h-9 rounded-lg border border-[#d9e2ef] bg-white px-2 text-sm text-[#12306c] outline-none focus:border-[#1e4e9c]"
            >
              <option value="">Semua minat</option>
              {interestFilters.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
            <button className="h-9 rounded-lg bg-[#1e4e9c] px-3 text-sm font-medium text-white hover:bg-[#183f80]">Terapkan</button>
          </form>
          <a
            className="inline-flex h-9 items-center rounded-lg border border-[#d9e2ef] bg-white px-3 text-sm font-medium text-[#12306c] hover:bg-[#f7f9fd]"
            href={exportHref}
          >
            Export Excel
          </a>
        </div>
      </div>

      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="text-xs tracking-wide text-[#8aa0b8]">
            <tr className="border-b border-[#e6eef8]">
              <th className="px-3 py-2 font-semibold">Faskes &amp; Kota</th>
              <th className="px-3 py-2 font-semibold">Contact &amp; Peran</th>
              <th className="px-3 py-2 font-semibold">Status Minat</th>
              <th className="px-3 py-2 font-semibold">Syarat Sebelum Beli</th>
              <th className="px-3 py-2 font-semibold">Est. Unit</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-3 py-8 text-[#8aa0b8]">
                  Belum ada feedback pada filter ini.
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr key={row.id} className="border-b border-[#eef3f8] align-top">
                  <td className="px-3 py-3">
                    <Link href={`/jawaban/${row.id}`} className="font-medium text-[#12306c] hover:text-[#1e4e9c]">
                      {row.organization}
                    </Link>
                    <p className="text-[#5c6b84]">{row.city}</p>
                    <p className="text-xs text-[#8aa0b8]">{row.product}</p>
                  </td>
                  <td className="px-3 py-3">
                    <p className="text-[#12306c]">
                      {row.contact}
                      {row.position ? <span className="text-[#5c6b84]"> ({row.position})</span> : null}
                    </p>
                    {row.roles.length ? <p className="italic text-[#5c6b84]">{row.roles.join(", ")}</p> : <p className="text-[#8aa0b8]">Peran belum diisi</p>}
                  </td>
                  <td className="px-3 py-3">
                    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${interestTone[row.interest] ?? "bg-[#f3f6fb] text-[#5c6b84]"}`}>
                      {interestMark[row.interest] ? `${interestMark[row.interest]} ` : ""}
                      {row.interestLabel}
                    </span>
                    {row.interestHint ? <p className="mt-1 text-xs text-[#5c6b84]">({row.interestHint})</p> : null}
                  </td>
                  <td className="px-3 py-3 text-[#12306c]">
                    {row.requirements.length ? (
                      <ul>
                        {row.requirements.map((item) => (
                          <li key={item}>• {item}</li>
                        ))}
                      </ul>
                    ) : (
                      <span className="text-[#8aa0b8]">—</span>
                    )}
                  </td>
                  <td className="px-3 py-3">
                    <p className="font-medium text-[#12306c]">{row.units}</p>
                    {row.models.length ? <p className="text-[#5c6b84]">{row.models.join(", ")}</p> : null}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
