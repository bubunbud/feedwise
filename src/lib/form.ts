import { formCopy } from "@/lib/form-copy";
import { isCountryCode } from "@/lib/countries";
import { formLanguageEnabled, type FormLang } from "@/lib/form-language";

export const questionTypes = [
  "rating",
  "single_choice",
  "multiple_choice",
  "text_field",
  "text_area",
  "date",
  "checkbox",
] as const;

export type QuestionType = (typeof questionTypes)[number];

export type FormOption = {
  id: string;
  optionText: string;
  optionTextEn?: string | null;
  optionValue: string;
  hasTextInput: boolean;
  order: number;
};

export type FormQuestion = {
  assignmentId: string;
  questionId: string;
  code: string;
  section: string;
  text: string;
  textEn?: string | null;
  description: string | null;
  descriptionEn?: string | null;
  note: string | null;
  noteEn?: string | null;
  fallback?: boolean;
  type: QuestionType;
  required: boolean;
  order: number;
  ratingMin: number;
  ratingMax: number;
  ratingHasNa: boolean;
  ratingHasComment: boolean;
  choiceMaxSelect: number | null;
  emptyFallback: string | null;
  options: FormOption[];
};

export type AssignmentSource = {
  id: string;
  order: number;
  isRequired: boolean | null;
  sectionOverride: string | null;
  questionTextOverride: string | null;
  questionTextOverrideEn?: string | null;
  noteOverride: string | null;
  noteOverrideEn?: string | null;
  question: {
    id: string;
    code: string;
    section: string;
    questionText: string;
    questionTextEn?: string | null;
    description: string | null;
    descriptionEn?: string | null;
    note: string | null;
    noteEn?: string | null;
    type: QuestionType;
    isRequired: boolean;
    ratingMin: number | null;
    ratingMax: number | null;
    ratingHasNa: boolean;
    ratingHasComment: boolean;
    choiceMaxSelect: number | null;
    emptyFallback: string | null;
    options: FormOption[];
  };
};

export type AnswerValue = {
  text: string;
  number: string;
  bool: boolean;
  date: string;
  choices: string[];
  other: string;
  na: boolean;
  comment: string;
};

export type FormValues = {
  organization: string;
  city: string;
  country: string;
  contact: string;
  position: string;
  phone: string;
  date: string;
  signatureDate: string;
  signature: string;
  stamp: string;
  answers: Record<string, AnswerValue>;
};

export type NormalizedAnswer = {
  questionId: string;
  answerText: string | null;
  answerNumber: number | null;
  answerBoolean: boolean | null;
  answerDate: string | null;
  answerJson: { values: string[]; other: string | null } | null;
  isNa: boolean;
  comment: string | null;
};

export function emptyAnswer(): AnswerValue {
  return {
    text: "",
    number: "",
    bool: false,
    date: "",
    choices: [],
    other: "",
    na: false,
    comment: "",
  };
}

export function todayInJakarta() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export function emptyValues(): FormValues {
  const today = todayInJakarta();
  return {
    organization: "",
    city: "",
    country: "",
    contact: "",
    position: "",
    phone: "",
    date: today,
    signatureDate: today,
    signature: "",
    stamp: "",
    answers: {},
  };
}

export function resolveForm(assignments: AssignmentSource[]): FormQuestion[] {
  return [...assignments]
    .sort((a, b) => a.order - b.order)
    .filter((assignment) => questionTypes.includes(assignment.question.type))
    .map((assignment) => {
      const question = assignment.question;
      return {
        assignmentId: assignment.id,
        questionId: question.id,
        code: question.code,
        section: assignment.sectionOverride?.trim() || question.section,
        text: assignment.questionTextOverride?.trim() || question.questionText,
        textEn: assignment.questionTextOverride?.trim()
          ? assignment.questionTextOverrideEn?.trim() || null
          : question.questionTextEn?.trim() || null,
        description: question.description,
        descriptionEn: question.descriptionEn?.trim() || null,
        note: assignment.noteOverride?.trim() || question.note,
        noteEn: assignment.noteOverride?.trim() ? assignment.noteOverrideEn?.trim() || null : question.noteEn?.trim() || null,
        type: question.type,
        required: assignment.isRequired ?? question.isRequired,
        order: assignment.order,
        ratingMin: question.ratingMin ?? 1,
        ratingMax: question.ratingMax ?? 5,
        ratingHasNa: question.ratingHasNa,
        ratingHasComment: question.ratingHasComment,
        choiceMaxSelect: question.choiceMaxSelect,
        emptyFallback: question.emptyFallback,
        options: [...question.options].sort((a, b) => a.order - b.order),
      };
    });
}

export function orderedSections(questions: FormQuestion[]) {
  const seen: string[] = [];
  for (const question of questions) {
    if (!seen.includes(question.section)) seen.push(question.section);
  }
  const rest = seen.filter((section) => section !== "Data Anda");
  return ["Data Anda", ...rest, "Tanda tangan"];
}

export function questionsInSection(questions: FormQuestion[], section: string) {
  return questions.filter((question) => question.section === section);
}

function clean(value: string | undefined) {
  return (value ?? "").trim();
}

export function localizeForm(questions: FormQuestion[], lang: FormLang): FormQuestion[] {
  if (lang !== "en" || !formLanguageEnabled) return questions;
  return questions.map((question) => ({
    ...question,
    text: question.textEn?.trim() || question.text,
    description: question.descriptionEn?.trim() || question.description,
    note: question.noteEn?.trim() || question.note,
    fallback: !question.textEn?.trim(),
    options: question.options.map((option) => ({
      ...option,
      optionText: option.optionTextEn?.trim() || option.optionText,
    })),
  }));
}

export function validateSubmission(
  questions: FormQuestion[],
  values: FormValues,
  intent: "draft" | "submit",
  lang: FormLang = "id",
): { ok: true; answers: NormalizedAnswer[] } | { ok: false; errors: string[] } {
  const errors: string[] = [];
  const answers: NormalizedAnswer[] = [];
  const text = formCopy(lang);

  if (intent === "submit") {
    if (!clean(values.organization)) errors.push(text.required(text.organization));
    if (!clean(values.city)) errors.push(text.required(text.city));
    if (!clean(values.country)) errors.push(text.choose(text.country));
    else if (!isCountryCode(values.country)) errors.push(text.unknown(text.country));
    if (!clean(values.position)) errors.push(text.required(text.position));
  } else if (clean(values.country) && !isCountryCode(values.country)) {
    errors.push(text.unknown(text.country));
  }

  for (const question of questions) {
    const raw = values.answers[question.questionId] ?? emptyAnswer();
    const normalized = normalizeAnswer(question, raw, intent, lang);
    if (typeof normalized === "string") {
      errors.push(normalized);
      continue;
    }
    answers.push(normalized);
  }

  if (errors.length) return { ok: false, errors };
  return { ok: true, answers };
}

function normalizeAnswer(
  question: FormQuestion,
  raw: AnswerValue,
  intent: "draft" | "submit",
  lang: FormLang,
): NormalizedAnswer | string {
  const base = {
    questionId: question.questionId,
    answerText: null as string | null,
    answerNumber: null as number | null,
    answerBoolean: null as boolean | null,
    answerDate: null as string | null,
    answerJson: null as NormalizedAnswer["answerJson"],
    isNa: false,
    comment: clean(raw.comment) || null,
  };
  const required = intent === "submit" && question.required;
  const label = question.text;
  const text = formCopy(lang);

  if (question.type === "rating") {
    if (raw.na && question.ratingHasNa) {
      return { ...base, isNa: true, comment: question.ratingHasComment ? base.comment : null };
    }
    if (!clean(raw.number)) {
      return required ? text.required(label) : { ...base, comment: question.ratingHasComment ? base.comment : null };
    }
    const value = Number(raw.number);
    if (!Number.isInteger(value) || value < question.ratingMin || value > question.ratingMax) {
      return text.between(label, question.ratingMin, question.ratingMax);
    }
    return {
      ...base,
      answerNumber: value,
      comment: question.ratingHasComment ? base.comment : null,
    };
  }

  if (question.type === "single_choice") {
    let value = clean(raw.text);
    if (!value && intent === "submit" && question.emptyFallback) value = question.emptyFallback;
    if (!value) return required ? text.choose(label) : base;
    const option = question.options.find((item) => item.optionValue === value);
    if (!option) return text.unknown(label);
    return { ...base, answerText: value, comment: option.hasTextInput ? clean(raw.other) || null : null };
  }

  if (question.type === "multiple_choice") {
    const choices = [...new Set(raw.choices.map((choice) => choice.trim()).filter(Boolean))];
    if (question.choiceMaxSelect && choices.length > question.choiceMaxSelect) {
      return text.maxChoiceError(label, question.choiceMaxSelect);
    }
    if (required && choices.length === 0) return text.choose(label);
    const known = new Set(question.options.map((option) => option.optionValue));
    if (choices.some((choice) => !known.has(choice))) return text.unknown(label);
    const otherOption = question.options.find((option) => option.hasTextInput && choices.includes(option.optionValue));
    return {
      ...base,
      answerJson: { values: choices, other: otherOption ? clean(raw.other) || null : null },
      comment: null,
    };
  }

  if (question.type === "checkbox") {
    if (required && !raw.bool) return text.check(label);
    return { ...base, answerBoolean: Boolean(raw.bool), comment: null };
  }

  if (question.type === "date") {
    const value = clean(raw.date);
    if (!value) return required ? text.required(label) : base;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return text.invalidDate(label);
    return { ...base, answerDate: value, comment: null };
  }

  const written = clean(raw.text);
  if (!written) return required ? text.required(label) : base;
  return { ...base, answerText: written, comment: null };
}

export function displayAnswer(
  question: Pick<FormQuestion, "type" | "options">,
  answer: {
    answerText: string | null;
    answerNumber: number | null;
    answerBoolean: boolean | null;
    answerDate: string | null;
    answerJson: unknown;
    isNa: boolean;
    comment: string | null;
  },
) {
  if (question.type === "rating") {
    if (answer.isNa) return "N/A";
    if (answer.answerNumber == null) return "—";
    return String(answer.answerNumber);
  }
  if (question.type === "checkbox") return answer.answerBoolean ? "Ya" : "Tidak";
  if (question.type === "date") return answer.answerDate ?? "—";
  if (question.type === "single_choice") {
    const option = question.options.find((item) => item.optionValue === answer.answerText);
    const label = option?.optionText ?? answer.answerText ?? "—";
    return answer.comment ? `${label}: ${answer.comment}` : label;
  }
  if (question.type === "multiple_choice") {
    const json = answer.answerJson as { values?: string[]; other?: string | null } | null;
    const values = json?.values ?? [];
    const labels = values.map((value) => question.options.find((item) => item.optionValue === value)?.optionText ?? value);
    if (json?.other) labels.push(json.other);
    return labels.length ? labels.join(", ") : "—";
  }
  return answer.answerText || "—";
}
