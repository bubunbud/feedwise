import type { FormLang } from "@/lib/form-language";

const sectionLabels: Record<string, string> = {
  "Data Anda": "Your details",
  "Kebutuhan Anda": "Your needs",
  "Kesan Anda": "Your impression",
  "Komentar Anda": "Your comments",
  "Ketertarikan Anda": "Your interest",
  "Kesimpulan Anda": "Your conclusion",
  "Tanda tangan": "Signature",
};

export function sectionLabel(section: string, lang: FormLang) {
  if (lang !== "en") return section;
  return sectionLabels[section] ?? section;
}

export function formCopy(lang: FormLang) {
  const en = lang === "en";
  return {
    languageLabel: en ? "Language" : "Bahasa",
    allProducts: en ? "All products" : "Semua produk",
    subtitle: en ? "Product introduction and market feedback" : "Form Perkenalan Produk & Market Feedback",
    sections: en ? "Form sections" : "Bagian form",
    organization: en ? "Hospital / facility / organization" : "RS / Faskes / Organisasi",
    city: en ? "City" : "Kota",
    country: en ? "Country" : "Negara",
    countryPlaceholder: en ? "Search country or code" : "Cari negara atau kode",
    countryHint: en ? "Type a name or code, for example ID" : "Ketik nama atau kode, misalnya ID",
    countryEmpty: en ? "No country found" : "Negara tidak ditemukan",
    contact: "Contact person",
    position: en ? "Position / department" : "Jabatan / departemen",
    phone: en ? "Phone / email" : "Telepon / email",
    date: en ? "Date" : "Tanggal",
    ratingHint: (min: number, max: number) =>
      en
        ? `Rate from ${min} (poor) to ${max} (excellent). Choose N/A if you cannot rate it.`
        : `Beri nilai dari ${min} (buruk) sampai ${max} (sangat baik). Pilih N/A jika Anda tidak dapat menilainya.`,
    nameSign: en ? "Name and signature" : "Nama dan tanda tangan",
    signerPlaceholder: en ? "Name of the person signing" : "Nama yang bertanda tangan",
    signatureCaptured: en ? "Signature captured." : "Tanda tangan sudah diambil.",
    clearSignature: en ? "Clear signature" : "Hapus tanda tangan",
    stamp: en ? "Official stamp (optional)" : "Cap resmi (opsional)",
    stampAlt: en ? "Stamp preview" : "Pratinjau cap",
    chooseStamp: en ? "Choose a stamp image" : "Pilih gambar cap",
    comment: en ? "Note (optional)" : "Catatan (opsional)",
    maxChoices: (count: number) => (en ? `Up to ${count} choices` : `Maksimal ${count} pilihan`),
    writeIn: en ? "Please specify" : "Tuliskan",
    saveDraft: en ? "Save draft" : "Simpan draf",
    send: en ? "Send feedback" : "Kirim Feedback",
    previewNote: en ? "Form preview. Answers are not sent." : "Pratinjau form. Jawaban tidak dikirim.",
    required: (label: string) => (en ? `${label} is required.` : `${label} wajib diisi.`),
    choose: (label: string) => (en ? `${label} must be selected.` : `${label} wajib dipilih.`),
    check: (label: string) => (en ? `${label} must be checked.` : `${label} wajib dicentang.`),
    between: (label: string, min: number, max: number) =>
      en ? `${label} must be between ${min} and ${max}.` : `${label} harus antara ${min} dan ${max}.`,
    unknown: (label: string) => (en ? `${label} contains an unknown choice.` : `${label} berisi pilihan yang tidak dikenal.`),
    maxChoiceError: (label: string, count: number) =>
      en ? `${label} allows at most ${count} choices.` : `${label} maksimal ${count} pilihan.`,
    invalidDate: (label: string) => (en ? `${label} is not a valid date.` : `${label} bukan tanggal yang valid.`),
    sentTitle: en ? "Feedback sent" : "Feedback terkirim",
    sentBody: (code: string, product: string) =>
      en
        ? `Thank you. Your feedback number is ${code} for ${product}.`
        : `Terima kasih. Nomor jawaban Anda ${code} untuk produk ${product}.`,
    sentAgain: en ? "Fill in another response for this product" : "Isi feedback lain untuk produk ini",
    sentOthers: en ? "See other products" : "Lihat produk lain",
  };
}
