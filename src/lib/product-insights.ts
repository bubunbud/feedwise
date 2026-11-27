export type InsightAnswer = {
  answerText: string | null;
  answerNumber: { toNumber?: () => number } | number | null;
  answerJson: unknown;
  isNa: boolean;
  question: {
    code: string;
    options: { optionText: string; optionValue: string }[];
  };
};

export type InsightSubmission = {
  respondentOrganization: string | null;
  respondentName: string | null;
  respondentPosition: string | null;
  answers: InsightAnswer[];
};

export type ProductInsights = {
  scores: {
    code: string;
    label: string;
    direct: number | null;
    brochure: number | null;
    gap: boolean;
  }[];
  speedNote: boolean;
  competitors: { label: string; share: number; sentiment: string }[];
  models: { label: string; share: number }[];
  cuffs: { label: string; share: number }[];
  concerns: { label: string; count: number }[];
  testimonials: { quote: string; attribution: string }[];
};

const parameters = [
  { code: "Q-DISPLAY", label: "Display & keterbacaan" },
  { code: "Q-BUILD", label: "Build quality & mounting" },
  { code: "Q-EASE", label: "Kemudahan penggunaan" },
  { code: "Q-CUFF-FIT", label: "Ukuran & ganti cuff" },
  { code: "Q-ACCURACY", label: "Keyakinan hasil ukur" },
  { code: "Q-SPEED", label: "Kecepatan ascending" },
  { code: "Q-POWER", label: "Baterai & daya" },
  { code: "Q-EMR", label: "Aplikasi & EMR" },
] as const;

const brands = [
  { label: "Omron", test: /omron/i },
  { label: "Riester / Welch Allyn", test: /riester|welch/i },
  { label: "Mindray / Philips", test: /mindray|philips/i },
  { label: "GE / Nihon Kohden", test: /nihon|\bge\b|general electric/i },
  { label: "Manual / aneroid", test: /manual|aneroid|raksa|sphygmo/i },
];

const concernThemes = [
  { label: "Konektivitas Bluetooth ke SIMRS", test: /bluetooth|simrs|emr|konektiv/i },
  { label: "Keraguan akurasi atau metode ascending", test: /ascending|akurasi/i },
  { label: "Ketersediaan cuff", test: /cuff/i },
  { label: "Harga", test: /harga|mahal|murah/i },
  { label: "Daya tahan / lifetime", test: /lifetime|awet|daya tahan/i },
];

const sentimentLabel: Record<string, string> = {
  lebih_baik: "PRO-50 +",
  sama: "Setara",
  lebih_buruk: "PRO-50 −",
  belum_yakin: "Belum yakin",
};

const modelOrder = [
  { value: "mobile", label: "Mobile" },
  { value: "desk", label: "Desk" },
  { value: "wall", label: "Wall" },
];

const cuffOrder = ["adult", "large", "child", "infant"];

export function productInsights(submissions: InsightSubmission[]): ProductInsights {
  const scores = parameters.map((parameter) => {
    const direct = average(submissions, parameter.code, "direct");
    const brochure = average(submissions, parameter.code, "brochure");
    return {
      code: parameter.code,
      label: parameter.label,
      direct,
      brochure,
      gap: direct != null && brochure != null && direct - brochure >= 0.5,
    };
  });
  const speed = scores.find((item) => item.code === "Q-SPEED");

  return {
    scores,
    speedNote: Boolean(speed?.gap),
    competitors: competitorRows(submissions),
    models: modelRows(submissions),
    cuffs: cuffRows(submissions),
    concerns: concernRows(submissions),
    testimonials: testimonialRows(submissions),
  };
}

function average(submissions: InsightSubmission[], code: string, channel: "direct" | "brochure") {
  const values = submissions.flatMap((item) => {
    if (channelOf(item) !== channel) return [];
    const answer = find(item, code);
    if (!answer || answer.isNa) return [];
    const value = numeric(answer.answerNumber);
    return value == null ? [] : [value];
  });
  if (!values.length) return null;
  return Math.round((values.reduce((sum, value) => sum + value, 0) / values.length) * 10) / 10;
}

function channelOf(item: InsightSubmission) {
  const seen = new Set(selected(item, "Q-SEE-VIA"));
  if (seen.has("demo") || seen.has("hands_on") || seen.has("event")) return "direct";
  if (seen.has("brosur")) return "brochure";
  return null;
}

function competitorRows(submissions: InsightSubmission[]) {
  const buckets = new Map<string, { count: number; sentiment: Map<string, number> }>();
  let base = 0;
  for (const item of submissions) {
    const text = find(item, "Q-CURRENT")?.answerText?.trim();
    if (!text) continue;
    base += 1;
    const label = brands.find((brand) => brand.test.test(text))?.label ?? "Lainnya";
    const bucket = buckets.get(label) ?? { count: 0, sentiment: new Map<string, number>() };
    bucket.count += 1;
    const compare = selected(item, "Q-COMPARE")[0];
    if (compare) bucket.sentiment.set(compare, (bucket.sentiment.get(compare) ?? 0) + 1);
    buckets.set(label, bucket);
  }
  return [...buckets.entries()]
    .map(([label, bucket]) => ({
      label,
      share: base ? Math.round((bucket.count / base) * 100) : 0,
      sentiment: leadingSentiment(bucket.sentiment),
    }))
    .sort((a, b) => b.share - a.share || a.label.localeCompare(b.label, "id"));
}

function leadingSentiment(counts: Map<string, number>) {
  const order = ["lebih_baik", "sama", "lebih_buruk", "belum_yakin"];
  const best = [...counts.entries()].sort((a, b) => b[1] - a[1] || order.indexOf(a[0]) - order.indexOf(b[0]))[0];
  return best ? (sentimentLabel[best[0]] ?? "—") : "—";
}

function modelRows(submissions: InsightSubmission[]) {
  const counts = modelOrder.map((model) => submissions.filter((item) => selected(item, "Q-MODEL").includes(model.value)).length);
  const shares = portions(counts);
  return modelOrder.map((model, index) => ({ label: model.label, share: shares[index] })).filter((item) => item.share > 0);
}

function cuffRows(submissions: InsightSubmission[]) {
  const answered = submissions.filter((item) => selected(item, "Q-CUFF-SIZE").length > 0);
  if (!answered.length) return [];
  const sample = answered.find((item) => find(item, "Q-CUFF-SIZE"));
  return cuffOrder
    .map((value) => ({
      label: optionText(sample, "Q-CUFF-SIZE", value),
      share: Math.round((answered.filter((item) => selected(item, "Q-CUFF-SIZE").includes(value)).length / answered.length) * 100),
    }))
    .filter((item) => item.share > 0);
}

function concernRows(submissions: InsightSubmission[]) {
  const counts = new Map<string, number>();
  for (const item of submissions) {
    const text = find(item, "Q-IMPROVE")?.answerText?.trim();
    if (!text) continue;
    const theme = concernThemes.find((item) => item.test.test(text))?.label ?? text;
    counts.set(theme, (counts.get(theme) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, "id"))
    .slice(0, 5);
}

function testimonialRows(submissions: InsightSubmission[]) {
  return submissions.flatMap((item) => {
    if (selected(item, "Q-COMMENT-USE")[0] !== "nama") return [];
    const quote = find(item, "Q-LIKE")?.answerText?.trim();
    if (!quote) return [];
    const attribution = [item.respondentName?.trim(), item.respondentPosition?.trim(), item.respondentOrganization?.trim()].filter(Boolean).join(", ");
    return [{ quote, attribution }];
  });
}

function portions(counts: number[]) {
  const total = counts.reduce((sum, count) => sum + count, 0);
  if (!total) return counts.map(() => 0);
  const exact = counts.map((count) => (count / total) * 100);
  const floors = exact.map((value) => Math.floor(value));
  let remain = 100 - floors.reduce((sum, value) => sum + value, 0);
  const order = exact
    .map((value, index) => ({ index, fraction: value - Math.floor(value) }))
    .sort((a, b) => b.fraction - a.fraction || a.index - b.index);
  for (const item of order) {
    if (remain <= 0) break;
    floors[item.index] += 1;
    remain -= 1;
  }
  return floors;
}

function optionText(item: InsightSubmission | undefined, code: string, value: string) {
  return find(item, code)?.question.options.find((option) => option.optionValue === value)?.optionText ?? value;
}

function selected(item: InsightSubmission | undefined, code: string) {
  const answer = find(item, code);
  if (!answer) return [];
  const json = answer.answerJson as { values?: unknown } | null;
  const values = Array.isArray(json?.values) ? json.values.filter((value): value is string => typeof value === "string" && value.length > 0) : [];
  if (values.length) return values;
  const text = answer.answerText?.trim();
  return text ? [text] : [];
}

function find(item: InsightSubmission | undefined, code: string) {
  return item?.answers.find((answer) => answer.question.code === code);
}

function numeric(value: InsightAnswer["answerNumber"]) {
  const number = typeof value === "number" ? value : value?.toNumber?.();
  return number == null || Number.isNaN(number) ? null : number;
}
