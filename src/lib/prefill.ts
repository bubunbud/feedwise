import { emptyAnswer, emptyValues, type FormQuestion, type FormValues } from "@/lib/form";

type StoredAnswer = {
  questionId: string;
  answerText: string | null;
  answerNumber: { toNumber?: () => number } | number | null;
  answerBoolean: boolean | null;
  answerDate: Date | null;
  answerJson: unknown;
  isNa: boolean;
  comment: string | null;
};

export function prefillValues(
  questions: FormQuestion[],
  submission?: {
    respondentName: string;
    respondentOrganization: string | null;
    respondentCity: string | null;
    respondentCountry?: string | null;
    respondentPosition: string | null;
    respondentPhone: string | null;
    submissionDate: Date;
    signatureDate: Date | null;
    answers: StoredAnswer[];
  } | null,
  attachments?: { fileType: string; dataUrl?: string }[],
): FormValues {
  const values = emptyValues();
  for (const question of questions) values.answers[question.questionId] = emptyAnswer();
  if (!submission) return values;
  values.organization = submission.respondentOrganization ?? "";
  values.city = submission.respondentCity ?? "";
  values.country = submission.respondentCountry ?? "";
  values.contact = submission.respondentName ?? "";
  values.position = submission.respondentPosition ?? "";
  values.phone = submission.respondentPhone ?? "";
  values.date = submission.submissionDate.toISOString().slice(0, 10);
  values.signatureDate = submission.signatureDate ? submission.signatureDate.toISOString().slice(0, 10) : values.date;
  values.signature = attachments?.find((item) => item.fileType === "signature")?.dataUrl ?? "";
  values.stamp = attachments?.find((item) => item.fileType === "stamp")?.dataUrl ?? "";
  for (const answer of submission.answers) {
    const json = answer.answerJson as { values?: string[]; other?: string | null } | null;
    const number = typeof answer.answerNumber === "number" ? answer.answerNumber : answer.answerNumber?.toNumber?.();
    values.answers[answer.questionId] = {
      text: answer.answerText ?? "",
      number: number == null ? "" : String(number),
      bool: Boolean(answer.answerBoolean),
      date: answer.answerDate ? answer.answerDate.toISOString().slice(0, 10) : "",
      choices: json?.values ?? [],
      other: json?.other ?? answer.comment ?? "",
      na: answer.isNa,
      comment: answer.comment ?? "",
    };
  }
  return values;
}

