import { describe, expect, it } from "vitest";
import { executiveSummary, formatRupiah, parseAmount, type ExecutiveSubmission } from "@/lib/executive";

function submission(patch: Partial<ExecutiveSubmission> & { answers?: ExecutiveSubmission["answers"] }): ExecutiveSubmission {
  return {
    id: patch.id ?? "s1",
    respondentOrganization: patch.respondentOrganization ?? "RS Contoh",
    respondentCity: patch.respondentCity ?? "Bandung",
    submissionDate: patch.submissionDate ?? new Date("2026-11-25T03:00:00.000Z"),
    product: patch.product ?? { code: "ABN-PRO-50", name: "ABN PRO-50" },
    answers: patch.answers ?? [],
  };
}

function choice(
  code: string,
  values: string[],
  options: { optionText: string; optionValue: string }[],
  store: "json" | "text" = "json",
) {
  return {
    answerText: store === "text" ? values[0] : null,
    answerNumber: null,
    answerJson: store === "json" ? { values } : null,
    isNa: false,
    question: { code, type: store === "text" ? "single_choice" : "multiple_choice", options },
  };
}

describe("executiveSummary", () => {
  const now = new Date("2026-11-25T03:00:00.000Z");
  const priority = [
    { optionText: "Akurasi", optionValue: "akurasi" },
    { optionText: "Harga", optionValue: "harga" },
    { optionText: "TKDN", optionValue: "tkdn" },
  ];
  const compare = [
    { optionText: "Lebih baik", optionValue: "lebih_baik" },
    { optionText: "Kurang lebih sama", optionValue: "sama" },
    { optionText: "Lebih buruk", optionValue: "lebih_buruk" },
    { optionText: "Belum yakin", optionValue: "belum_yakin" },
  ];

  const rows = [
    submission({
      id: "a",
      respondentOrganization: "RS Hasan Sadikin",
      answers: [
        { answerText: null, answerNumber: 5, answerJson: null, isNa: false, question: { code: "Q-ACCURACY", type: "rating", options: [] } },
        { answerText: null, answerNumber: 3, answerJson: null, isNa: false, question: { code: "Q-SPEED", type: "rating", options: [] } },
        { answerText: "10", answerNumber: null, answerJson: null, isNa: false, question: { code: "Q-UNITS", type: "text_field", options: [] } },
        { answerText: "4.500.000", answerNumber: null, answerJson: null, isNa: false, question: { code: "Q-PRICE", type: "text_field", options: [] } },
        choice("Q-INTEREST", ["sangat_tertarik"], [{ optionText: "Sangat tertarik", optionValue: "sangat_tertarik" }], "text"),
        choice("Q-PRIORITY", ["akurasi", "harga"], priority),
        choice("Q-COMPARE", ["lebih_baik"], compare, "text"),
      ],
    }),
    submission({
      id: "b",
      respondentOrganization: "RS Hasan Sadikin",
      submissionDate: new Date("2026-11-10T03:00:00.000Z"),
      answers: [
        choice("Q-PRIORITY", ["akurasi", "tkdn"], priority),
        choice("Q-COMPARE", ["sama"], compare, "text"),
      ],
    }),
    submission({
      id: "c",
      respondentOrganization: "RS Borromeus",
      answers: [choice("Q-COMPARE", ["belum_yakin"], compare, "text")],
    }),
  ];

  const summary = executiveSummary(rows, now);

  it("menghitung faskes unik, skor, pipeline, dan hot lead", () => {
    expect(summary.headline).toBe("ABN PRO-50");
    expect(summary.respondents).toBe(2);
    expect(summary.thisWeek).toBe(2);
    expect(summary.score).toBe(4);
    expect(summary.positive).toBe(50);
    expect(summary.pipelineUnits).toBe(10);
    expect(summary.pipelineValue).toBe(45_000_000);
    expect(summary.hotLeads).toBe(1);
    expect(formatRupiah(45_000_000)).toBe("Rp 45 Juta");
  });

  it("mengurutkan faktor pembelian dan perbandingan", () => {
    expect(summary.factors[0]).toEqual({ label: "Akurasi", percent: 100 });
    expect(summary.factors.map((item) => item.label)).toEqual(["Akurasi", "Harga", "TKDN"]);
    expect(summary.comparison.map((item) => [item.value, item.percent])).toEqual([
      ["lebih_baik", 33],
      ["sama", 33],
      ["belum_yakin", 33],
      ["lebih_buruk", 0],
    ]);
  });

  it("membaca angka rupiah", () => {
    expect(parseAmount("Rp 1.850.000")).toBe(1_850_000);
    expect(parseAmount("sekitar 12 unit")).toBe(12);
    expect(formatRupiah(1_850_000_000)).toBe("Rp 1,85 Miliar");
  });
});
