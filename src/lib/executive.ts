export type ExecutiveAnswer = {
  answerText: string | null;
  answerNumber: { toNumber?: () => number } | number | null;
  answerJson: unknown;
  isNa: boolean;
  question: {
    code: string;
    type: string;
    options: { optionText: string; optionValue: string }[];
  };
};

export type ExecutiveSubmission = {
  id: string;
  respondentOrganization: string | null;
  respondentCity: string | null;
  submissionDate: Date;
  product: { code: string; name: string };
  answers: ExecutiveAnswer[];
};

export type ExecutiveSummary = {
  headline: string;
  respondents: number;
  thisWeek: number;
  score: number | null;
  positive: number | null;
  pipelineValue: number | null;
  pipelineUnits: number | null;
  hotLeads: number;
  factors: { label: string; percent: number }[];
  comparison: { label: string; value: string; percent: number }[];
};

const COMPARE_ORDER = ["lebih_baik", "sama", "belum_yakin", "lebih_buruk"] as const;

export function executiveSummary(submissions: ExecutiveSubmission[], now = new Date()): ExecutiveSummary {
  const respondents = new Set(submissions.map((item) => respondentKey(item)));
  const weekStart = startOfWeek(now);
  const today = calendarDate(now);
  const thisWeek = new Set(
    submissions
      .filter((item) => {
        const day = calendarDate(item.submissionDate);
        return day >= weekStart && day <= today;
      })
      .map((item) => respondentKey(item)),
  );

  const ratings = submissions.flatMap((item) =>
    item.answers.flatMap((answer) => {
      if (answer.question.type !== "rating" || answer.isNa) return [];
      const value = numeric(answer.answerNumber);
      return value == null ? [] : [value];
    }),
  );
  const score = ratings.length ? round1(ratings.reduce((sum, value) => sum + value, 0) / ratings.length) : null;
  const positive = ratings.length ? Math.round((ratings.filter((value) => value >= 4).length / ratings.length) * 100) : null;

  let pipelineValue = 0;
  let pipelineUnits = 0;
  let priced = false;
  let countedUnits = false;
  for (const item of submissions) {
    const units = parseAmount(textAnswer(item, "Q-UNITS"));
    const price = parseAmount(textAnswer(item, "Q-PRICE"));
    if (units != null && units > 0) {
      pipelineUnits += units;
      countedUnits = true;
      if (price != null && price > 0) {
        pipelineValue += units * price;
        priced = true;
      }
    }
  }

  const hot = new Set(
    submissions
      .filter((item) => selected(item, "Q-INTEREST").includes("sangat_tertarik"))
      .map((item) => respondentKey(item)),
  );

  const factorCounts = new Map<string, { label: string; count: number }>();
  let factorRespondents = 0;
  for (const item of submissions) {
    const values = selected(item, "Q-PRIORITY");
    if (!values.length) continue;
    factorRespondents += 1;
    const answer = findAnswer(item, "Q-PRIORITY");
    for (const value of values) {
      const current = factorCounts.get(value) ?? { label: optionLabel(answer, value), count: 0 };
      current.count += 1;
      factorCounts.set(value, current);
    }
  }
  const factors = [...factorCounts.values()]
    .map((item) => ({ label: item.label, percent: factorRespondents ? Math.round((item.count / factorRespondents) * 100) : 0 }))
    .sort((a, b) => b.percent - a.percent || a.label.localeCompare(b.label, "id"))
    .slice(0, 5);

  const compareAnswer = submissions.flatMap((item) => item.answers).find((answer) => answer.question.code === "Q-COMPARE");
  const compareCounts = new Map<string, number>();
  let compareRespondents = 0;
  for (const item of submissions) {
    const values = selected(item, "Q-COMPARE");
    if (!values.length) continue;
    compareRespondents += 1;
    compareCounts.set(values[0], (compareCounts.get(values[0]) ?? 0) + 1);
  }
  const known = new Set<string>(COMPARE_ORDER);
  const extra = [...compareCounts.keys()].filter((value) => !known.has(value));
  const comparison = [...COMPARE_ORDER, ...extra].map((value) => ({
    label: optionLabel(compareAnswer, value),
    value,
    percent: compareRespondents ? Math.round(((compareCounts.get(value) ?? 0) / compareRespondents) * 100) : 0,
  }));

  return {
    headline: headline(submissions),
    respondents: respondents.size,
    thisWeek: thisWeek.size,
    score,
    positive,
    pipelineValue: priced ? pipelineValue : null,
    pipelineUnits: countedUnits ? pipelineUnits : null,
    hotLeads: hot.size,
    factors,
    comparison: compareRespondents ? comparison : [],
  };
}

export function formatRupiah(value: number) {
  if (value >= 1_000_000_000) {
    return `Rp ${trimNumber(value / 1_000_000_000)} Miliar`;
  }
  if (value >= 1_000_000) {
    return `Rp ${trimNumber(value / 1_000_000)} Juta`;
  }
  return `Rp ${Math.round(value).toLocaleString("id-ID")}`;
}

export function cityName(city: string | null) {
  return city?.trim() || "Tanpa kota";
}

function headline(submissions: ExecutiveSubmission[]) {
  const codes = new Set(submissions.map((item) => item.product.code));
  if (codes.size !== 1) return "Semua produk";
  return [...codes][0].replace("-", " ");
}

function respondentKey(item: ExecutiveSubmission) {
  const organization = item.respondentOrganization?.trim().toLocaleLowerCase("id");
  return organization || item.id;
}

function findAnswer(item: ExecutiveSubmission, code: string) {
  return item.answers.find((answer) => answer.question.code === code);
}

function textAnswer(item: ExecutiveSubmission, code: string) {
  return findAnswer(item, code)?.answerText ?? null;
}

function selected(item: ExecutiveSubmission, code: string) {
  const answer = findAnswer(item, code);
  if (!answer) return [];
  const json = answer.answerJson as { values?: unknown } | null;
  const values = Array.isArray(json?.values) ? json.values.filter((value): value is string => typeof value === "string" && value.length > 0) : [];
  if (values.length) return values;
  const text = answer.answerText?.trim();
  return text ? [text] : [];
}

function optionLabel(answer: ExecutiveAnswer | undefined, value: string) {
  return answer?.question.options.find((option) => option.optionValue === value)?.optionText ?? value;
}

function numeric(value: ExecutiveAnswer["answerNumber"]) {
  const number = typeof value === "number" ? value : value?.toNumber?.();
  return number == null || Number.isNaN(number) ? null : number;
}

export function parseAmount(raw: string | null) {
  if (!raw) return null;
  const match = raw.match(/\d[\d.,]*/);
  if (!match) return null;
  const text = match[0];
  let normalized = text;
  if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(text)) normalized = text.replace(/\./g, "").replace(",", ".");
  else if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(text)) normalized = text.replace(/,/g, "");
  else normalized = text.replace(",", ".");
  const value = Number(normalized);
  return Number.isFinite(value) ? value : null;
}

function calendarDate(date: Date) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

function startOfWeek(now: Date) {
  const [year, month, day] = calendarDate(now).split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  const weekday = date.getUTCDay();
  date.setUTCDate(date.getUTCDate() - (weekday === 0 ? 6 : weekday - 1));
  return date.toISOString().slice(0, 10);
}

function round1(value: number) {
  return Math.round(value * 10) / 10;
}

function trimNumber(value: number) {
  return value.toLocaleString("id-ID", { maximumFractionDigits: 2 });
}
