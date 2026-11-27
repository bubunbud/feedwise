import { describe, expect, it } from "vitest";
import { salesTrackerRows, type TrackerSubmission } from "@/lib/sales-tracker";

function submission(patch: Partial<TrackerSubmission> & Pick<TrackerSubmission, "id">): TrackerSubmission {
  return {
    submissionCode: patch.submissionCode ?? patch.id,
    respondentOrganization: patch.respondentOrganization ?? "RS Contoh",
    respondentCity: patch.respondentCity ?? "Bandung",
    respondentName: patch.respondentName ?? "dr. Hendra",
    respondentPosition: patch.respondentPosition ?? "Ka. IGD",
    product: patch.product ?? { code: "ABN-PRO-50" },
    answers: patch.answers ?? [],
    id: patch.id,
  };
}

const interestOptions = [
  { optionText: "Sangat tertarik: mohon kirimkan quotation/penawaran kepada saya", optionValue: "sangat_tertarik" },
  { optionText: "Tertarik: saya memerlukan informasi lebih lanjut", optionValue: "tertarik" },
];
const beforeOptions = [
  { optionText: "Penawaran harga", optionValue: "penawaran" },
  { optionText: "Lainnya", optionValue: "lainnya" },
];

describe("salesTrackerRows", () => {
  const rows = salesTrackerRows([
    submission({
      id: "b",
      respondentOrganization: "Klinik Utama Sehat",
      answers: [
        { answerText: "tertarik", answerJson: null, question: { code: "Q-INTEREST", options: interestOptions } },
        { answerText: "4", answerJson: null, question: { code: "Q-UNITS", options: [] } },
        {
          answerText: null,
          answerJson: { values: ["rekomendasi"] },
          question: { code: "Q-ROLE", options: [{ optionText: "Merekomendasikan / memengaruhi", optionValue: "rekomendasi" }] },
        },
      ],
    }),
    submission({
      id: "a",
      respondentOrganization: "RSUD Cibinong",
      respondentCity: "Kab. Bogor",
      answers: [
        { answerText: "sangat_tertarik", answerJson: null, question: { code: "Q-INTEREST", options: interestOptions } },
        { answerText: "15 unit", answerJson: null, question: { code: "Q-UNITS", options: [] } },
        {
          answerText: null,
          answerJson: { values: ["penawaran", "lainnya"], other: "Sertifikat TKDN" },
          question: { code: "Q-BEFORE", options: beforeOptions },
        },
        {
          answerText: null,
          answerJson: { values: ["mobile"] },
          question: { code: "Q-MODEL", options: [{ optionText: "Mobile (trolley)", optionValue: "mobile" }] },
        },
      ],
    }),
  ]);

  it("mengurutkan minat paling tinggi di atas dan membaca isian sales", () => {
    expect(rows.map((row) => row.organization)).toEqual(["RSUD Cibinong", "Klinik Utama Sehat"]);
    expect(rows[0]).toMatchObject({
      city: "Kab. Bogor",
      contact: "dr. Hendra",
      position: "Ka. IGD",
      interest: "sangat_tertarik",
      interestHint: "Minta Quotation",
      units: "15 Unit",
      models: ["Mobile (trolley)"],
      requirements: ["Penawaran harga", "Sertifikat TKDN"],
    });
    expect(rows[1].roles).toEqual(["Merekomendasikan / memengaruhi"]);
    expect(rows[1].interestHint).toBe("Butuh Info");
  });

  it("menyaring menurut status minat", () => {
    const hot = salesTrackerRows(
      [
        submission({
          id: "a",
          answers: [{ answerText: "sangat_tertarik", answerJson: null, question: { code: "Q-INTEREST", options: interestOptions } }],
        }),
        submission({
          id: "b",
          respondentOrganization: "Klinik",
          answers: [{ answerText: "tertarik", answerJson: null, question: { code: "Q-INTEREST", options: interestOptions } }],
        }),
      ],
      "sangat_tertarik",
    );
    expect(hot.map((row) => row.id)).toEqual(["a"]);
  });
});
