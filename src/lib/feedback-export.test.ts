import ExcelJS from "exceljs";
import { describe, expect, it } from "vitest";
import { feedbackListWorkbook, type FeedbackExportSubmission } from "@/lib/feedback-export";
import type { AssignmentSource } from "@/lib/form";
import { submissionListWhere } from "@/lib/submission-list";

function question(id: string, code: string, order: number, text: string | null): AssignmentSource {
  return {
    id,
    order,
    isRequired: null,
    sectionOverride: null,
    questionTextOverride: text,
    noteOverride: null,
    question: {
      id,
      code,
      section: "Kesan Anda",
      questionText: "Teks bank",
      description: null,
      note: null,
      type: "rating",
      isRequired: false,
      ratingMin: 1,
      ratingMax: 5,
      ratingHasNa: true,
      ratingHasComment: true,
      choiceMaxSelect: null,
      emptyFallback: null,
      options: [],
    },
  };
}

const submission: FeedbackExportSubmission = {
  submissionCode: "FBK-2026-000009",
  status: "submitted",
  submissionMethod: "sales_interview",
  submissionDate: new Date("2026-11-27T00:00:00.000Z"),
  signatureDate: new Date("2026-11-27T00:00:00.000Z"),
  respondentName: "dr. Akmal",
  respondentOrganization: "Rs. Hasan Sadikin",
  respondentCity: "Bandung",
  respondentCountry: "ID",
  respondentPosition: "Dokter",
  respondentPhone: "0812",
  internalNote: "Rahasia peninjau",
  submittedBy: { name: "Sales A" },
  product: {
    code: "ABN-PRO-50",
    name: "ABN PRO-50",
    questions: [question("q2", "Q-2", 2, null), question("q1", "Q-1", 1, "Kecepatan PRO-50")],
  },
  answers: [
    {
      questionId: "q1",
      answerText: null,
      answerNumber: 4,
      answerBoolean: null,
      answerDate: null,
      answerJson: null,
      isNa: false,
      comment: "Cepat",
      question: {
        code: "Q-1",
        section: "Kesan Anda",
        questionText: "Teks bank",
        type: "rating",
        options: [],
      },
    },
  ],
  attachments: [{ fileType: "signature" }],
};

describe("feedbackListWorkbook", () => {
  it("menulis identitas dan seluruh pertanyaan sesuai urutan form", async () => {
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(await feedbackListWorkbook([submission], false));
    const list = workbook.getWorksheet("Daftar");
    const detail = workbook.getWorksheet("Rincian");
    expect(list?.getRow(1).getCell(10).value).toBe("Negara");
    expect(list?.getRow(2).getCell(1).value).toBe("FBK-2026-000009");
    expect(list?.getRow(2).getCell(10).value).toBe("Indonesia (ID)");
    expect(list?.getRow(2).getCell(15).value).toBe("Ada");
    expect(list?.getRow(2).getCell(16).value).toBe("Tidak");
    expect(list?.getRow(1).getCell(17).value).toBeNull();
    expect(detail?.getRow(2).getCell(16).value).toBe("Kecepatan PRO-50");
    expect(detail?.getRow(2).getCell(17).value).toBe("4");
    expect(detail?.getRow(2).getCell(18).value).toBe("Cepat");
    expect(detail?.getRow(3).getCell(15).value).toBe("Q-2");
    expect(detail?.getRow(3).getCell(17).value).toBe("");
  });

  it("menambahkan catatan internal hanya untuk peninjau", async () => {
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(await feedbackListWorkbook([submission], true));
    const list = workbook.getWorksheet("Daftar");
    expect(list?.getRow(1).getCell(17).value).toBe("Catatan internal");
    expect(list?.getRow(2).getCell(17).value).toBe("Rahasia peninjau");
  });
});

describe("submissionListWhere", () => {
  it("memakai pencarian, produk, status, dan pemilik yang sama dengan daftar", () => {
    expect(
      submissionListWhere({ q: " hasan ", status: "draft", productId: "p1", userId: "u1" }),
    ).toMatchObject({
      submittedByUserId: "u1",
      status: "draft",
      productId: "p1",
      OR: [
        { submissionCode: { contains: "hasan", mode: "insensitive" } },
        { respondentName: { contains: "hasan", mode: "insensitive" } },
        { respondentOrganization: { contains: "hasan", mode: "insensitive" } },
      ],
    });
    expect(submissionListWhere({ status: "lain" })).toEqual({});
  });
});
