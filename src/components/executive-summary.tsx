import { formatRupiah, type ExecutiveSummary } from "@/lib/executive";

const compareColor: Record<string, string> = {
  lebih_baik: "#1e4e9c",
  sama: "#6f93c4",
  belum_yakin: "#c4a35a",
  lebih_buruk: "#b55252",
};

export function ExecutiveSummaryView({
  summary,
  cities,
  city,
  hidden,
}: {
  summary: ExecutiveSummary;
  cities: string[];
  city: string;
  hidden: { name: string; value: string }[];
}) {
  return (
    <section className="rounded-2xl border border-[#e6eef8] bg-white p-4 shadow-[0_8px_24px_rgba(18,48,108,0.06)] sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#eef3f8] pb-4">
        <h2 className="text-sm font-semibold tracking-wide text-[#12306c] sm:text-base">
          {summary.headline} <span className="font-medium text-[#8aa0b8]">|</span> MARKET FEEDBACK &amp; PRODUCT LAUNCH DASHBOARD
        </h2>
        <form className="flex items-center gap-2" action="/laporan">
          {hidden.map((field) => (
            <input key={field.name} type="hidden" name={field.name} value={field.value} />
          ))}
          <label className="text-xs font-medium text-[#5c6b84]" htmlFor="kota">
            Filter
          </label>
          <select
            id="kota"
            name="kota"
            defaultValue={city}
            className="h-9 rounded-lg border border-[#d9e2ef] bg-white px-2 text-sm text-[#12306c] outline-none focus:border-[#1e4e9c]"
          >
            <option value="">Semua Kota</option>
            {cities.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
          <button className="h-9 rounded-lg bg-[#1e4e9c] px-3 text-sm font-medium text-white hover:bg-[#183f80]">Terapkan</button>
        </form>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Metric label="TOTAL RESPONDEN" value={`${summary.respondents.toLocaleString("id-ID")} Faskes`}>
          <p className={summary.thisWeek > 0 ? "text-sm font-medium text-[#1d6b45]" : "text-sm text-[#8aa0b8]"}>
            {summary.thisWeek > 0 ? `▲ +${summary.thisWeek.toLocaleString("id-ID")} minggu ini` : "0 minggu ini"}
          </p>
        </Metric>
        <Metric label="SKOR PRODUK (CSAT)" value={summary.score == null ? "—" : `${summary.score.toLocaleString("id-ID")} / 5,0`}>
          {summary.score == null ? (
            <p className="text-sm text-[#8aa0b8]">Belum ada rating</p>
          ) : (
            <p className="flex flex-wrap items-center gap-2 text-sm text-[#5c6b84]">
              <Stars value={summary.score} />
              <span>({summary.positive}% Positif ≥ 4)</span>
            </p>
          )}
        </Metric>
        <Metric label="POTENSI PIPELINE" value={summary.pipelineValue == null ? "—" : formatRupiah(summary.pipelineValue)}>
          <p className="text-sm text-[#5c6b84]">
            {summary.pipelineUnits == null ? "Belum ada jumlah unit" : `(Est. ${Math.round(summary.pipelineUnits).toLocaleString("id-ID")} Unit)`}
          </p>
        </Metric>
        <Metric label="HOT LEADS" value={`${summary.hotLeads.toLocaleString("id-ID")} Faskes`}>
          <p className="text-sm text-[#5c6b84]">(Minta Quote)</p>
        </Metric>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <article className="rounded-xl border border-[#e6eef8] p-4">
          <h3 className="text-xs font-semibold tracking-wide text-[#12306c]">TOP 5 FAKTOR PENENTU PEMBELIAN (BUYING FACTOR)</h3>
          {summary.factors.length === 0 ? (
            <p className="mt-6 text-sm text-[#8aa0b8]">Belum ada jawaban faktor pembelian pada filter ini.</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {summary.factors.map((factor) => (
                <li key={factor.label} className="grid grid-cols-[7.5rem_1fr_2.5rem] items-center gap-2 text-sm">
                  <span className="truncate text-[#12306c]" title={factor.label}>
                    {factor.label}
                  </span>
                  <span className="h-3 overflow-hidden rounded-full bg-[#e7f1fd]">
                    <span className="block h-full rounded-full bg-[#1e4e9c]" style={{ width: `${Math.max(factor.percent, 2)}%` }} />
                  </span>
                  <span className="text-right font-medium text-[#12306c]">{factor.percent}%</span>
                </li>
              ))}
            </ul>
          )}
        </article>
        <article className="rounded-xl border border-[#e6eef8] p-4">
          <h3 className="text-xs font-semibold tracking-wide text-[#12306c]">PERBANDINGAN VS KOMPETITOR SAAT INI</h3>
          {summary.comparison.length === 0 ? (
            <p className="mt-6 text-sm text-[#8aa0b8]">Belum ada perbandingan pada filter ini.</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {summary.comparison.map((item) => (
                <li key={item.value}>
                  <div className="flex items-center justify-between gap-3 rounded-lg px-3 py-2 text-sm text-white" style={{ background: compareColor[item.value] ?? "#5c6b84" }}>
                    <span>{item.label}</span>
                    <span className="font-semibold">{item.percent}%</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </article>
      </div>
    </section>
  );
}

function Metric({ label, value, children }: { label: string; value: string; children: React.ReactNode }) {
  return (
    <article className="rounded-xl border border-[#e6eef8] bg-[#f7f9fd] px-4 py-3">
      <p className="text-[11px] font-semibold tracking-wide text-[#8aa0b8]">{label}</p>
      <p className="mt-1 text-xl font-semibold text-[#12306c]">{value}</p>
      <div className="mt-1">{children}</div>
    </article>
  );
}

function Stars({ value }: { value: number }) {
  return (
    <span className="inline-flex" role="img" aria-label={`${value} dari 5`}>
      {[1, 2, 3, 4, 5].map((star) => {
        const fill = Math.min(1, Math.max(0, value - (star - 1)));
        return (
          <span key={star} className="relative inline-block text-base leading-none" aria-hidden>
            <span className="text-[#d5deea]">★</span>
            <span className="absolute inset-0 overflow-hidden text-[#d4a017]" style={{ width: `${fill * 100}%` }}>
              ★
            </span>
          </span>
        );
      })}
    </span>
  );
}
