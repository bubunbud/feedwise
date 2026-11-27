import type { ProductInsights } from "@/lib/product-insights";

const modelColor = ["#1e4e9c", "#6f93c4", "#c4a35a"];

export function ProductInsightsView({ insights }: { insights: ProductInsights }) {
  const noted = insights.scores.some((item) => item.gap);
  return (
    <section className="rounded-2xl border border-[#e6eef8] bg-white p-4 shadow-[0_8px_24px_rgba(18,48,108,0.06)] sm:p-5">
      <h2 className="border-b border-[#eef3f8] pb-4 text-sm font-semibold tracking-wide text-[#12306c] sm:text-base">
        EVALUASI TEKNIS PRODUK &amp; INTELIJEN PASAR
      </h2>

      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <article className="rounded-xl border border-[#e6eef8] p-4">
          <h3 className="text-xs font-semibold tracking-wide text-[#12306c]">1. SKOR PERFORMA TEKNIS (SKALA 1–5)</h3>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[28rem] text-left text-sm">
              <thead className="text-xs text-[#8aa0b8]">
                <tr className="border-b border-[#e6eef8]">
                  <th className="py-2 pr-3 font-semibold">Parameter</th>
                  <th className="px-3 py-2 text-center font-semibold">Demo / coba</th>
                  <th className="px-3 py-2 text-center font-semibold">Brosur</th>
                </tr>
              </thead>
              <tbody>
                {insights.scores.map((row) => (
                  <tr key={row.code} className="border-b border-[#eef3f8]">
                    <td className="py-2 pr-3 text-[#12306c]">{row.label}</td>
                    <td className="px-3 py-2 text-center font-medium text-[#12306c]">{scoreText(row.direct)}</td>
                    <td className="px-3 py-2 text-center font-medium text-[#12306c]">
                      {scoreText(row.brochure)}
                      {row.gap ? <span className="text-[#9a3412]"> *</span> : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {noted ? (
            <p className="mt-3 text-xs text-[#5c6b84]">
              * Skor lebih rendah pada responden yang hanya melihat brosur.
              {insights.speedNote ? " Kecepatan ascending naik setelah unit dilihat atau dicoba secara langsung." : ""}
            </p>
          ) : (
            <p className="mt-3 text-xs text-[#8aa0b8]">N/A berarti belum ada nilai pada cara melihat produk tersebut.</p>
          )}
        </article>

        <div className="space-y-4">
          <article className="rounded-xl border border-[#e6eef8] p-4">
            <h3 className="text-xs font-semibold tracking-wide text-[#12306c]">2. PETA KOMPETITOR (INSTALLED BASE)</h3>
            {insights.competitors.length === 0 ? (
              <p className="mt-4 text-sm text-[#8aa0b8]">Belum ada merek perangkat yang disebutkan.</p>
            ) : (
              <table className="mt-3 w-full text-left text-sm">
                <thead className="text-xs text-[#8aa0b8]">
                  <tr className="border-b border-[#e6eef8]">
                    <th className="py-2 pr-3 font-semibold">Merek eksisting</th>
                    <th className="px-3 py-2 text-right font-semibold">Pangsa</th>
                    <th className="px-3 py-2 font-semibold">Sentimen</th>
                  </tr>
                </thead>
                <tbody>
                  {insights.competitors.map((row) => (
                    <tr key={row.label} className="border-b border-[#eef3f8]">
                      <td className="py-2 pr-3 text-[#12306c]">{row.label}</td>
                      <td className="px-3 py-2 text-right font-medium text-[#12306c]">{row.share}%</td>
                      <td className="px-3 py-2 text-[#5c6b84]">{row.sentiment}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </article>

          <article className="rounded-xl border border-[#e6eef8] p-4">
            <h3 className="text-xs font-semibold tracking-wide text-[#12306c]">3. KEBUTUHAN MODEL &amp; UKURAN CUFF</h3>
            <p className="mt-3 text-sm text-[#12306c]">Model unit</p>
            {insights.models.length === 0 ? (
              <p className="mt-2 text-sm text-[#8aa0b8]">Belum ada model yang dipilih.</p>
            ) : (
              <>
                <div className="mt-2 flex h-3 overflow-hidden rounded-full bg-[#e7f1fd]">
                  {insights.models.map((item, index) => (
                    <span key={item.label} style={{ width: `${item.share}%`, background: modelColor[index % modelColor.length] }} />
                  ))}
                </div>
                <p className="mt-2 text-sm text-[#5c6b84]">{insights.models.map((item) => `${item.label} ${item.share}%`).join(" · ")}</p>
              </>
            )}
            <p className="mt-4 text-sm text-[#12306c]">Ukuran cuff</p>
            {insights.cuffs.length === 0 ? (
              <p className="mt-2 text-sm text-[#8aa0b8]">Belum ada ukuran cuff yang dipilih.</p>
            ) : (
              <p className="mt-1 text-sm text-[#5c6b84]">{insights.cuffs.map((item) => `${item.label} (${item.share}%)`).join(", ")}</p>
            )}
          </article>
        </div>
      </div>

      <div className="mt-4">
        <h3 className="text-xs font-semibold tracking-wide text-[#12306c]">4. LOG KELUHAN TEKNIS &amp; BANK TESTIMONI</h3>
        <div className="mt-3 grid gap-4 lg:grid-cols-2">
          <article className="rounded-xl border border-[#e6eef8] p-4">
            <h4 className="text-xs font-semibold tracking-wide text-[#8aa0b8]">ISU / KEKHAWATIRAN TERBANYAK</h4>
            {insights.concerns.length === 0 ? (
              <p className="mt-3 text-sm text-[#8aa0b8]">Belum ada keluhan yang ditulis.</p>
            ) : (
              <ul className="mt-3 space-y-2 text-sm text-[#12306c]">
                {insights.concerns.map((item) => (
                  <li key={item.label}>
                    • {item.label} <span className="text-[#8aa0b8]">({item.count}x)</span>
                  </li>
                ))}
              </ul>
            )}
          </article>
          <article className="rounded-xl border border-[#e6eef8] p-4">
            <h4 className="text-xs font-semibold tracking-wide text-[#8aa0b8]">TESTIMONI SIAP PUBLIKASI (IZIN: NAMA)</h4>
            {insights.testimonials.length === 0 ? (
              <p className="mt-3 text-sm text-[#8aa0b8]">Belum ada komentar yang diizinkan dipublikasikan dengan nama.</p>
            ) : (
              <ul className="mt-3 space-y-3">
                {insights.testimonials.map((item) => (
                  <li key={`${item.attribution}-${item.quote}`}>
                    <p className="text-sm text-[#12306c]">“{item.quote}”</p>
                    {item.attribution ? <p className="mt-1 text-xs text-[#5c6b84]">— {item.attribution}</p> : null}
                  </li>
                ))}
              </ul>
            )}
          </article>
        </div>
      </div>
    </section>
  );
}

function scoreText(value: number | null) {
  return value == null ? "N/A" : value.toLocaleString("id-ID", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}
