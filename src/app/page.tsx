import type { Metadata } from "next";
import Link from "next/link";
import { Inter } from "next/font/google";
import { portalCopy, portalHref, portalLang } from "@/lib/portal-copy";
import { prisma } from "@/lib/prisma";

const portalFont = Inter({ subsets: ["latin"], weight: ["400", "500", "600", "700"] });

export const dynamic = "force-dynamic";

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string }>;
}): Promise<Metadata> {
  const filters = await searchParams;
  const text = portalCopy(portalLang(filters.lang));
  return { title: text.title, description: text.description };
}

export default async function PortalPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; kategori?: string; lang?: string }>;
}) {
  const filters = await searchParams;
  const query = (filters.q ?? "").trim();
  const category = (filters.kategori ?? "").trim();
  const lang = portalLang(filters.lang);
  const text = portalCopy(lang);
  const products = await prisma.product.findMany({
    where: {
      deletedAt: null,
      isActive: true,
      questions: { some: {} },
      ...(category ? { category } : {}),
      ...(query
        ? {
            OR: [
              { name: { contains: query, mode: "insensitive" } },
              { code: { contains: query, mode: "insensitive" } },
              { category: { contains: query, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    include: { _count: { select: { questions: true } } },
    orderBy: [{ category: "asc" }, { name: "asc" }],
  });
  const categories = await prisma.product.findMany({
    where: { deletedAt: null, isActive: true, questions: { some: {} } },
    select: { category: true },
    distinct: ["category"],
    orderBy: { category: "asc" },
  });

  return (
    <main lang={text.htmlLang} className={`${portalFont.className} min-h-screen bg-[#f3f6fb] text-[#12306c]`}>
      <header className="bg-[#12306c] text-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-5 md:px-6">
          <div>
            <div className="inline-flex items-center gap-2 rounded-lg bg-white px-2 py-1">
              <img src="/sugih-logo.png" alt="Sugih" className="h-6 w-auto md:h-[29px]" />
              <img src="/feedwise-wordmark.png?v=word" alt="Feedwise" className="h-4 w-auto md:h-[19px]" />
            </div>
            <p className="mt-2 text-sm font-medium tracking-wide text-white/90 md:text-base">Product & Market Feedback</p>
            <p className="mt-1 text-base font-semibold tracking-wide text-white md:text-xl">PT. Sugih Instrumendo Abadi</p>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex rounded-lg border border-white/25 p-0.5 text-xs font-medium" aria-label={text.languageLabel}>
              <Link
                href={portalHref("id", query, category)}
                hrefLang="id"
                suppressHydrationWarning
                aria-current={lang === "id" ? "true" : undefined}
                className={`rounded-md px-2.5 py-1 ${lang === "id" ? "bg-white text-[#12306c]" : "text-white/80 hover:text-white"}`}
              >
                IND
              </Link>
              <Link
                href={portalHref("en", query, category)}
                hrefLang="en"
                suppressHydrationWarning
                aria-current={lang === "en" ? "true" : undefined}
                className={`rounded-md px-2.5 py-1 ${lang === "en" ? "bg-white text-[#12306c]" : "text-white/80 hover:text-white"}`}
              >
                ENG
              </Link>
            </div>
            <Link href="/masuk" suppressHydrationWarning className="whitespace-nowrap rounded-lg border border-white/25 px-3 py-1.5 text-sm text-white hover:bg-white/10">
              {text.signIn}
            </Link>
          </div>
        </div>
        <div className="mx-auto max-w-6xl px-4 pb-24 pt-4 md:px-6 md:pb-28 md:pt-8">
          <h1 className="max-w-2xl text-3xl font-semibold leading-tight tracking-tight md:text-4xl">{text.headline}</h1>
          <p className="mt-4 max-w-2xl text-sm leading-6 text-white/75 md:text-base">{text.lead}</p>
        </div>
      </header>

      <div className="mx-auto -mt-14 max-w-6xl px-4 pb-16 md:-mt-16 md:px-6">
        <ol className="grid gap-3 md:grid-cols-3">
          {text.steps.map((step) => (
            <li key={step.n} className="rounded-2xl border border-[#e6eef8] bg-white p-4 shadow-[0_8px_24px_rgba(18,48,108,0.08)]">
              <span className="text-xs font-semibold text-[#1e4e9c]">{step.n}</span>
              <h2 className="mt-1 font-semibold">{step.title}</h2>
              <p className="mt-1 text-sm leading-6 text-[#5c6b84]">{step.text}</p>
            </li>
          ))}
        </ol>

        <section className="mt-10">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-xl font-semibold">{text.catalogTitle}</h2>
              <p className="mt-1 text-sm text-[#5c6b84]">{text.ready(products.length, category)}</p>
            </div>
            <form className="flex w-full flex-wrap gap-2 sm:w-auto sm:max-w-full">
              {lang === "en" ? <input type="hidden" name="lang" value="en" /> : null}
              <input
                name="q"
                defaultValue={query}
                placeholder={text.searchPlaceholder}
                className="h-10 w-full rounded-lg border border-[#d9e2ef] bg-white px-3 text-sm text-[#12306c] outline-none focus:border-[#1e4e9c] sm:w-96"
              />
              <select
                name="kategori"
                defaultValue={category}
                className="h-10 rounded-lg border border-[#d9e2ef] bg-white px-3 text-sm text-[#12306c] outline-none focus:border-[#1e4e9c]"
              >
                <option value="">{text.allCategories}</option>
                {categories.map((item) => (
                  <option key={item.category}>{item.category}</option>
                ))}
              </select>
              <button className="h-10 rounded-lg bg-[#1e4e9c] px-4 text-sm font-medium text-white hover:bg-[#183f80]">{text.search}</button>
            </form>
          </div>

          {products.length === 0 ? (
            <p className="mt-6 rounded-2xl border border-[#e6eef8] bg-white px-5 py-10 text-center text-sm text-[#5c6b84] shadow-[0_8px_24px_rgba(18,48,108,0.06)]">
              {text.empty}
            </p>
          ) : (
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {products.map((product) => (
                <article
                  key={product.id}
                  className="flex flex-col overflow-hidden rounded-2xl border border-[#e6eef8] bg-white shadow-[0_8px_24px_rgba(18,48,108,0.08)]"
                >
                  <div className="flex h-48 items-center justify-center bg-[#f7f9fd]">
                    {product.imageUrl ? (
                      <img src={`/api/berkas/produk/${product.id}`} alt={product.name} className="h-full w-full object-contain p-4" />
                    ) : (
                      <span className="text-3xl font-semibold tracking-wide text-[#1e4e9c]/30">{product.code}</span>
                    )}
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex items-center justify-between gap-3">
                      <span className="rounded-full bg-[#e7f1fd] px-2.5 py-1 text-xs font-medium text-[#1e4e9c]">{product.category}</span>
                      <span className="text-xs text-[#8aa0b8]">{text.questions(product._count.questions)}</span>
                    </div>
                    <p className="mt-3 text-xs font-medium tracking-wide text-[#8aa0b8]">{product.code}</p>
                    <h3 className="mt-1 text-lg font-semibold leading-snug">{product.name}</h3>
                    <p className="mt-2 line-clamp-3 flex-1 text-sm leading-6 text-[#5c6b84]">
                      {lang === "en" && product.descriptionEn?.trim() ? product.descriptionEn : product.description}
                    </p>
                    <Link
                      href={lang === "en" ? `/f/${product.code}?lang=en` : `/f/${product.code}`}
                      suppressHydrationWarning
                      className="mt-4 inline-flex h-10 items-center justify-center rounded-lg bg-[#1e4e9c] text-sm font-medium text-white hover:bg-[#183f80]"
                    >
                      {text.fill}
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <footer className="mt-12 border-t border-[#e6eef8] pt-6 text-sm text-[#8aa0b8]">
          <p>PT. Sugih Instrumendo Abadi · Feedwise</p>
          <p className="mt-1">{text.footerNote}</p>
        </footer>
      </div>
    </main>
  );
}
