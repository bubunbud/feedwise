import ExcelJS from "exceljs";
import { countryLabel } from "@/lib/countries";
import { resolveForm, type AssignmentSource, type QuestionType } from "@/lib/form";
import { formatDate, methodLabel, statusLabel } from "@/lib/labels";
import { answerLabel } from "@/lib/report";

type StoredAnswer = {
  questionId: string;
  answerText: string | null;
  answerNumber: { toNumber?: () => number } | number | null;
  answerBoolean: boolean | null;
  answerDate: Date | null;
  answerJson: unknown;
  isNa: boolean;
  comment: string | null;
  question: {
    code: string;
    section: string;
    questionText: string;
    type: string;
    options: { id: string; optionText: string; optionValue: string; hasTextInput: boolean; order: number }[];
  };
};

export type FeedbackExportSubmission = {
  submissionCode: string;
  status: keyof typeof statusLabel;
  submissionMethod: keyof typeof methodLabel;
  submissionDate: Date;
  signatureDate: Date | null;
  respondentName: string;
  respondentOrganization: string | null;
  respondentCity: string | null;
  respondentCountry: string | null;
  respondentPosition: string | null;
  respondentPhone: string | null;
  internalNote: string | null;
  submittedBy: { name: string } | null;
  product: { code: string; name: string; questions: AssignmentSource[] };
  answers: StoredAnswer[];
  attachments: { fileType: string }[];
};

const listHeaders = [
  "Kode",
  "Produk",
  "Nama produk",
  "Status",
  "Metode",
  "Tanggal",
  "Tanggal pengesahan",
  "Organisasi",
  "Kota",
  "Negara",
  "Contact",
  "Jabatan",
  "Telepon",
  "Dikumpulkan oleh",
  "Tanda tangan",
  "Cap",
];

const detailHeaders = [
  "Kode",
  "Produk",
  "Nama produk",
  "Status",
  "Metode",
  "Tanggal",
  "Organisasi",
  "Kota",
  "Negara",
  "Contact",
  "Jabatan",
  "Telepon",
  "Dikumpulkan oleh",
  "Bagian",
  "Kode pertanyaan",
  "Pertanyaan",
  "Jawaban",
  "Catatan",
];

export async function feedbackListWorkbook(submissions: FeedbackExportSubmission[], includeInternal: boolean) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Feedwise";
  const list = workbook.addWorksheet("Daftar");
  const detail = workbook.addWorksheet("Rincian");
  const summaryHeaders = includeInternal ? [...listHeaders, "Catatan internal"] : listHeaders;
  writeSheet(list, summaryHeaders);
  writeSheet(detail, detailHeaders);

  for (const submission of submissions) {
    const identity = [
      submission.submissionCode,
      submission.product.code,
      submission.product.name,
      statusLabel[submission.status],
      methodLabel[submission.submissionMethod],
      formatDate(submission.submissionDate),
      submission.signatureDate ? formatDate(submission.signatureDate) : "",
      submission.respondentOrganization ?? "",
      submission.respondentCity ?? "",
      countryLabel(submission.respondentCountry),
      submission.respondentName,
      submission.respondentPosition ?? "",
      submission.respondentPhone ?? "",
      submission.submittedBy?.name ?? "",
    ];
    const summary = [
      ...identity.slice(0, 14),
      submission.attachments.some((file) => file.fileType === "signature") ? "Ada" : "Tidak",
      submission.attachments.some((file) => file.fileType === "stamp") ? "Ada" : "Tidak",
    ];
    if (includeInternal) summary.push(submission.internalNote ?? "");
    list.addRow(summary);

    const lines = answerLines(submission);
    const detailIdentity = [...identity.slice(0, 6), ...identity.slice(7, 14)];
    for (const line of lines) {
      detail.addRow([...detailIdentity, line.section, line.code, line.question, line.answer, line.comment]);
    }
  }

  fit(list, summaryHeaders.length);
  fit(detail, detailHeaders.length);
  return workbook.xlsx.writeBuffer();
}

function answerLines(submission: FeedbackExportSubmission) {
  const questions = resolveForm(submission.product.questions);
  const used = new Set<string>();
  const lines = questions.map((question) => {
    used.add(question.questionId);
    const answer = submission.answers.find((item) => item.questionId === question.questionId);
    return {
      section: question.section,
      code: question.code,
      question: question.text,
      answer: answer ? answerLabel({ type: question.type, options: question.options }, answer) : "",
      comment: answer?.comment ?? "",
    };
  });
  for (const answer of submission.answers) {
    if (used.has(answer.questionId)) continue;
    lines.push({
      section: answer.question.section,
      code: answer.question.code,
      question: answer.question.questionText,
      answer: answerLabel(
        { type: answer.question.type as QuestionType, options: answer.question.options },
        answer,
      ),
      comment: answer.comment ?? "",
    });
  }
  if (lines.length === 0) lines.push({ section: "", code: "", question: "", answer: "", comment: "" });
  return lines;
}

function writeSheet(sheet: ExcelJS.Worksheet, headers: string[]) {
  sheet.addRow(headers);
  sheet.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
  sheet.getRow(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF12306C" } };
  sheet.views = [{ state: "frozen", ySplit: 1 }];
  sheet.columns = headers.map((header) => ({ width: Math.min(42, Math.max(16, header.length + 6)) }));
}

function fit(sheet: ExcelJS.Worksheet, columns: number) {
  sheet.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: Math.max(sheet.rowCount, 1), column: columns },
  };
}
