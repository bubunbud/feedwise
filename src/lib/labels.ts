import type { QuestionType } from "@/lib/form";

export const questionTypeLabel: Record<QuestionType, string> = {
  rating: "Rating",
  single_choice: "Pilihan tunggal",
  multiple_choice: "Pilihan ganda",
  text_field: "Teks singkat",
  text_area: "Teks panjang",
  date: "Tanggal",
  checkbox: "Centang",
};

export const statusLabel = {
  draft: "Draft",
  submitted: "Completed",
  reviewed: "Reviewed",
} as const;

export const methodLabel = {
  direct_customer: "Tautan publik",
  sales_interview: "Wawancara sales",
} as const;

export function formatDate(value: Date | string | null | undefined) {
  if (!value) return "—";
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function formatDateTime(value: Date | string | null | undefined) {
  if (!value) return "—";
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}
