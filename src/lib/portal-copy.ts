export type PortalLang = "id" | "en";

export function portalLang(value?: string | null): PortalLang {
  return value === "en" ? "en" : "id";
}

export function portalHref(lang: PortalLang, query = "", category = "") {
  const params = new URLSearchParams();
  if (lang === "en") params.set("lang", "en");
  if (query) params.set("q", query);
  if (category) params.set("kategori", category);
  const search = params.toString();
  return search ? `/?${search}` : "/";
}

type PortalCopy = {
  htmlLang: "id" | "en";
  title: string;
  description: string;
  signIn: string;
  languageLabel: string;
  kicker: string;
  headline: string;
  lead: string;
  steps: { n: string; title: string; text: string }[];
  catalogTitle: string;
  ready: (count: number, category: string) => string;
  searchPlaceholder: string;
  allCategories: string;
  search: string;
  empty: string;
  questions: (count: number) => string;
  fill: string;
  footerNote: string;
};

const copy: Record<PortalLang, PortalCopy> = {
  id: {
    htmlLang: "id",
    title: "Feedback produk · Feedwise",
    description: "Pilih produk PT. Sugih Instrumendo Abadi dan isi product & market feedback tanpa masuk.",
    signIn: "Masuk panel",
    languageLabel: "Bahasa",
    kicker: "Umpan balik produk dan pasar",
    headline: "Bagikan kesan Anda tentang produk yang digunakan",
    lead: "Pilih produk di bawah ini, lalu isi form tanpa perlu login. Masukan dipakai untuk pengembangan produk dan pasar, bukan untuk uji klinis atau validasi.",
    steps: [
      { n: "01", title: "Pilih produk", text: "Cari produk ABN yang Anda gunakan dari daftar di halaman ini." },
      { n: "02", title: "Isi kesan/feedback Anda", text: "Form menanyakan pengalaman pemakaian. Draf bisa disimpan dan dilanjutkan." },
      { n: "03", title: "Kirim masukan", text: "Setelah terkirim, Anda mendapat nomor feedback sebagai bukti." },
    ],
    catalogTitle: "Produk yang menerima feedback",
    ready: (count, category) => `${count} produk siap diisi${category ? ` dalam kategori ${category}` : ""}.`,
    searchPlaceholder: "Cari nama atau kode",
    allCategories: "Semua kategori",
    search: "Cari",
    empty: "Belum ada produk yang cocok. Ubah kata pencarian, atau kembali lagi nanti.",
    questions: (count) => `${count} pertanyaan`,
    fill: "Isi feedback",
    footerNote: "Tim internal dapat masuk ke panel untuk mengelola produk, jawaban, dan laporan.",
  },
  en: {
    htmlLang: "en",
    title: "Product feedback · Feedwise",
    description: "Choose a PT. Sugih Instrumendo Abadi product and share product and market feedback without signing in.",
    signIn: "Staff sign in",
    languageLabel: "Language",
    kicker: "Product and market feedback",
    headline: "Share your impression of the product you use",
    lead: "Choose a product below, then fill in the form without signing in. Feedback is used for product and market development, not for clinical trials or validation.",
    steps: [
      { n: "01", title: "Choose a product", text: "Find the ABN product you use from the list on this page." },
      { n: "02", title: "Share your feedback", text: "The form asks about your experience with the product. A draft can be saved and continued later." },
      { n: "03", title: "Send your response", text: "After it is sent, you receive a feedback number as confirmation." },
    ],
    catalogTitle: "Products open for feedback",
    ready: (count, category) =>
      `${count} ${count === 1 ? "product" : "products"} ready to fill in${category ? ` in ${category}` : ""}.`,
    searchPlaceholder: "Search by name or code",
    allCategories: "All categories",
    search: "Search",
    empty: "No products match. Change the search, or come back later.",
    questions: (count) => `${count} ${count === 1 ? "question" : "questions"}`,
    fill: "Fill in feedback",
    footerNote: "Internal staff can sign in to the panel to manage products, responses, and reports.",
  },
};

export function portalCopy(lang: PortalLang) {
  return copy[lang];
}
