import { parseAmount } from "@/lib/executive";

export type TrackerAnswer = {
  answerText: string | null;
  answerJson: unknown;
  question: {
    code: string;
    options: { optionText: string; optionValue: string }[];
  };
};

export type TrackerSubmission = {
  id: string;
  submissionCode: string;
  respondentOrganization: string | null;
  respondentCity: string | null;
  respondentName: string | null;
  respondentPosition: string | null;
  product: { code: string };
  answers: TrackerAnswer[];
};

export type SalesTrackerRow = {
  id: string;
  code: string;
  product: string;
  organization: string;
  city: string;
  contact: string;
  position: string;
  roles: string[];
  interest: string;
  interestLabel: string;
  interestHint: string;
  requirements: string[];
  units: string;
  models: string[];
};

export const interestFilters = [
  { value: "sangat_tertarik", label: "Sangat Tertarik" },
  { value: "tertarik", label: "Tertarik" },
  { value: "mungkin", label: "Mungkin Nanti" },
  { value: "tidak", label: "Tidak Tertarik" },
] as const;

const interestRank: Record<string, number> = {
  sangat_tertarik: 0,
  tertarik: 1,
  mungkin: 2,
  tidak: 3,
};

const interestCopy: Record<string, { label: string; hint: string }> = {
  sangat_tertarik: { label: "Sangat Tertarik", hint: "Minta Quotation" },
  tertarik: { label: "Tertarik", hint: "Butuh Info" },
  mungkin: { label: "Mungkin Nanti", hint: "Perlu follow-up" },
  tidak: { label: "Tidak Tertarik", hint: "Tidak dilanjutkan" },
};

export function salesTrackerRows(submissions: TrackerSubmission[], interest = "") {
  const rows = submissions.map(toRow);
  const filtered = interest ? rows.filter((row) => row.interest === interest) : rows;
  return filtered.sort(
    (a, b) =>
      (interestRank[a.interest] ?? 9) - (interestRank[b.interest] ?? 9) ||
      a.organization.localeCompare(b.organization, "id") ||
      a.city.localeCompare(b.city, "id"),
  );
}

function toRow(item: TrackerSubmission): SalesTrackerRow {
  const interest = selected(item, "Q-INTEREST")[0] ?? "";
  const copy = interestCopy[interest];
  const units = parseAmount(textOf(item, "Q-UNITS"));
  return {
    id: item.id,
    code: item.submissionCode,
    product: item.product.code,
    organization: item.respondentOrganization?.trim() || "Tanpa organisasi",
    city: item.respondentCity?.trim() || "Tanpa kota",
    contact: item.respondentName?.trim() || "—",
    position: item.respondentPosition?.trim() || "",
    roles: labels(item, "Q-ROLE"),
    interest,
    interestLabel: copy?.label ?? (interest ? optionText(item, "Q-INTEREST", interest) : "Belum diisi"),
    interestHint: copy?.hint ?? "",
    requirements: requirementLabels(item),
    units: units == null ? "—" : `${Math.round(units).toLocaleString("id-ID")} Unit`,
    models: labels(item, "Q-MODEL"),
  };
}

function requirementLabels(item: TrackerSubmission) {
  const answer = find(item, "Q-BEFORE");
  if (!answer) return [];
  const json = answer.answerJson as { values?: unknown; other?: unknown } | null;
  const values = Array.isArray(json?.values) ? json.values.filter((value): value is string => typeof value === "string" && value.length > 0) : [];
  const other = typeof json?.other === "string" ? json.other.trim() : "";
  return values.map((value) => (value === "lainnya" && other ? other : optionText(item, "Q-BEFORE", value)));
}

function labels(item: TrackerSubmission, code: string) {
  return selected(item, code).map((value) => optionText(item, code, value));
}

function textOf(item: TrackerSubmission, code: string) {
  return find(item, code)?.answerText ?? null;
}

function selected(item: TrackerSubmission, code: string) {
  const answer = find(item, code);
  if (!answer) return [];
  const json = answer.answerJson as { values?: unknown } | null;
  const values = Array.isArray(json?.values) ? json.values.filter((value): value is string => typeof value === "string" && value.length > 0) : [];
  if (values.length) return values;
  const text = answer.answerText?.trim();
  return text ? [text] : [];
}

function optionText(item: TrackerSubmission, code: string, value: string) {
  return find(item, code)?.question.options.find((option) => option.optionValue === value)?.optionText ?? value;
}

function find(item: TrackerSubmission, code: string) {
  return item.answers.find((answer) => answer.question.code === code);
}
