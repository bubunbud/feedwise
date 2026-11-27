import { describe, expect, it } from "vitest";
import { emptyValues, localizeForm, resolveForm, validateSubmission, type AssignmentSource, type FormQuestion } from "@/lib/form";
import { ratingAverages } from "@/lib/report";

const ratingQuestion: FormQuestion = {
  assignmentId: "a1",
  questionId: "q1",
  code: "Q-SPEED",
  section: "Kesan Anda",
  text: "Kecepatan pengukuran",
  description: null,
  note: "Catatan khusus PRO-50",
  type: "rating",
  required: false,
  order: 1,
  ratingMin: 1,
  ratingMax: 5,
  ratingHasNa: true,
  ratingHasComment: true,
  choiceMaxSelect: null,
  emptyFallback: null,
  options: [],
};

describe("resolveForm", () => {
  it("memakai override produk dan mengurutkan assignment", () => {
    const source: AssignmentSource[] = [
      {
        id: "b",
        order: 2,
        isRequired: true,
        sectionOverride: null,
        questionTextOverride: null,
        noteOverride: null,
        question: baseQuestion("q2", "Q-B", "Umum"),
      },
      {
        id: "a",
        order: 1,
        isRequired: null,
        sectionOverride: "Kesan khusus",
        questionTextOverride: "Kecepatan PRO-50",
        noteOverride: "Metode ascending",
        question: baseQuestion("q1", "Q-A", "Kesan Anda"),
      },
    ];
    const form = resolveForm(source);
    expect(form.map((item) => item.code)).toEqual(["Q-A", "Q-B"]);
    expect(form[0]).toMatchObject({
      text: "Kecepatan PRO-50",
      section: "Kesan khusus",
      note: "Metode ascending",
      required: false,
    });
    expect(form[1].required).toBe(true);
  });
});

describe("localizeForm", () => {
  it("memakai teks Inggris yang ada dan mempertahankan teks Indonesia bila kosong", () => {
    const [shown] = localizeForm(
      [
        {
          ...ratingQuestion,
          textEn: "Measurement speed",
          descriptionEn: null,
          noteEn: null,
          options: [{ id: "1", optionText: "Lebih baik", optionTextEn: "Better", optionValue: "lebih_baik", hasTextInput: false, order: 1 }],
        },
      ],
      "en",
    );
    expect(shown.text).toBe("Measurement speed");
    expect(shown.note).toBe("Catatan khusus PRO-50");
    expect(shown.fallback).toBe(false);
    expect(shown.options[0].optionText).toBe("Better");
  });
});

describe("validateSubmission", () => {
  it("menolak kirim tanpa identitas wajib", () => {
    const values = emptyValues();
    const result = validateSubmission([ratingQuestion], values, "submit");
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors).toContain("RS / Faskes / Organisasi wajib diisi.");
      expect(result.errors).toContain("Kota wajib diisi.");
      expect(result.errors).toContain("Jabatan / departemen wajib diisi.");
      expect(result.errors).toContain("Negara wajib dipilih.");
    }
  });

  it("menerima N/A pada rating", () => {
    const values = emptyValues();
    values.organization = "RS Harapan Sehat";
    values.city = "Jakarta";
    values.position = "Dokter";
    values.country = "ID";
    values.answers[ratingQuestion.questionId] = {
      text: "",
      number: "",
      bool: false,
      date: "",
      choices: [],
      other: "",
      na: true,
      comment: "Belum mencoba",
    };
    const result = validateSubmission([ratingQuestion], values, "submit");
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.answers[0]).toMatchObject({ isNa: true, comment: "Belum mencoba" });
  });

  it("membatasi pilihan ganda dan mengisi jawaban kosong", () => {
    const choice: FormQuestion = {
      ...ratingQuestion,
      questionId: "q3",
      type: "multiple_choice",
      text: "Prioritas",
      choiceMaxSelect: 3,
      options: [1, 2, 3, 4].map((number) => ({
        id: String(number),
        optionText: String(number),
        optionValue: String(number),
        hasTextInput: false,
        order: number,
      })),
    };
    const consent: FormQuestion = {
      ...ratingQuestion,
      questionId: "q4",
      type: "single_choice",
      text: "Izin",
      emptyFallback: "tidak",
      options: [{ id: "1", optionText: "Tidak", optionValue: "tidak", hasTextInput: false, order: 1 }],
    };
    const values = emptyValues();
    values.organization = "RS Harapan Sehat";
    values.city = "Jakarta";
    values.position = "Dokter";
    values.country = "ID";
    values.answers[choice.questionId] = { ...emptyAnswerSafe(), choices: ["1", "2", "3", "4"] };
    const tooMany = validateSubmission([choice, consent], values, "submit");
    expect(tooMany.ok).toBe(false);
    values.answers[choice.questionId].choices = ["1", "2"];
    const ok = validateSubmission([choice, consent], values, "submit");
    expect(ok.ok).toBe(true);
    if (ok.ok) expect(ok.answers.find((item) => item.questionId === "q4")?.answerText).toBe("tidak");
  });
});

describe("ratingAverages", () => {
  it("mengabaikan N/A", () => {
    const averages = ratingAverages([
      { questionText: "Display", answerNumber: 5, isNa: false, type: "rating" },
      { questionText: "Display", answerNumber: 3, isNa: false, type: "rating" },
      { questionText: "Display", answerNumber: null, isNa: true, type: "rating" },
    ]);
    expect(averages).toEqual([{ name: "Display", nilai: 4 }]);
  });
});

function emptyAnswerSafe() {
  return { text: "", number: "", bool: false, date: "", choices: [] as string[], other: "", na: false, comment: "" };
}

function baseQuestion(id: string, code: string, section: string): AssignmentSource["question"] {
  return {
    id,
    code,
    section,
    questionText: "Teks bank",
    description: null,
    note: "Catatan bank",
    type: "text_field",
    isRequired: false,
    ratingMin: null,
    ratingMax: null,
    ratingHasNa: false,
    ratingHasComment: false,
    choiceMaxSelect: null,
    emptyFallback: null,
    options: [],
  };
}
