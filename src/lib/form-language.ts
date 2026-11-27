/**
 * Sakelar konsep bahasa form dan pratinjau.
 * Ubah menjadi false untuk kembali ke bahasa Indonesia saja.
 * Teks Inggris yang sudah tersimpan tidak dihapus, hanya tidak ditampilkan.
 */
export const formLanguageEnabled = true;

export type FormLang = "id" | "en";

export function formLang(value?: string | null): FormLang {
  if (!formLanguageEnabled) return "id";
  return value === "en" ? "en" : "id";
}
