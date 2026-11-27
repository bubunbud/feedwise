import { prisma } from "@/lib/prisma";
import { displayAnswer, type FormQuestion } from "@/lib/form";

export type ReportFilters = {
  productId?: string;
  from?: string;
  to?: string;
  status?: string;
  userId?: string;
};

export function submissionWhere(filters: ReportFilters) {
  return {
    ...(filters.userId ? { submittedByUserId: filters.userId } : {}),
    ...(filters.productId ? { productId: filters.productId } : {}),
    ...(filters.status ? { status: filters.status as "draft" | "submitted" | "reviewed" } : {}),
    ...(filters.from || filters.to
      ? {
          submissionDate: {
            ...(filters.from ? { gte: new Date(filters.from) } : {}),
            ...(filters.to ? { lte: new Date(filters.to) } : {}),
          },
        }
      : {}),
  };
}

export async function loadSubmissions(filters: ReportFilters) {
  return prisma.feedbackSubmission.findMany({
    where: submissionWhere(filters),
    include: {
      product: true,
      submittedBy: true,
      answers: { include: { question: { include: { options: true } } } },
      attachments: true,
    },
    orderBy: { createdAt: "desc" },
  });
}

export function ratingAverages(
  rows: { questionText: string; answerNumber: number | null; isNa: boolean; type: string }[],
) {
  const buckets = new Map<string, number[]>();
  for (const row of rows) {
    if (row.type !== "rating" || row.isNa || row.answerNumber == null) continue;
    const list = buckets.get(row.questionText) ?? [];
    list.push(row.answerNumber);
    buckets.set(row.questionText, list);
  }
  return [...buckets.entries()].map(([name, values]) => ({
    name,
    nilai: Math.round((values.reduce((sum, value) => sum + value, 0) / values.length) * 10) / 10,
  }));
}

export function reportByCity(
  submissions: {
    respondentCity: string | null;
    respondentOrganization: string | null;
    answers: {
      answerNumber: { toNumber?: () => number } | number | null;
      isNa: boolean;
      question: { type: string };
    }[];
  }[],
) {
  const buckets = new Map<string, { jumlah: number; ratings: number[]; orgs: Set<string> }>();
  for (const item of submissions) {
    const name = item.respondentCity?.trim() || "Tanpa kota";
    const bucket = buckets.get(name) ?? { jumlah: 0, ratings: [], orgs: new Set<string>() };
    bucket.jumlah += 1;
    const organization = item.respondentOrganization?.trim();
    if (organization) bucket.orgs.add(organization);
    for (const answer of item.answers) {
      if (answer.question.type !== "rating" || answer.isNa || answer.answerNumber == null) continue;
      const value = typeof answer.answerNumber === "number" ? answer.answerNumber : answer.answerNumber.toNumber?.();
      if (value == null || Number.isNaN(value)) continue;
      bucket.ratings.push(value);
    }
    buckets.set(name, bucket);
  }
  return [...buckets.entries()]
    .map(([name, bucket]) => ({
      name,
      jumlah: bucket.jumlah,
      rata: bucket.ratings.length
        ? Math.round((bucket.ratings.reduce((sum, value) => sum + value, 0) / bucket.ratings.length) * 10) / 10
        : null,
      organisasi: bucket.orgs.size,
    }))
    .sort((a, b) => b.jumlah - a.jumlah || a.name.localeCompare(b.name, "id"));
}

export function countsByDay(dates: Date[]) {
  const buckets = new Map<string, number>();
  for (const date of dates) {
    const key = date.toISOString().slice(0, 10);
    buckets.set(key, (buckets.get(key) ?? 0) + 1);
  }
  return [...buckets.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([name, jumlah]) => ({ name, jumlah }));
}

export function answerLabel(
  question: Pick<FormQuestion, "type" | "options">,
  answer: {
    answerText: string | null;
    answerNumber: { toNumber?: () => number } | number | null;
    answerBoolean: boolean | null;
    answerDate: Date | null;
    answerJson: unknown;
    isNa: boolean;
    comment: string | null;
  },
) {
  const number = typeof answer.answerNumber === "number" ? answer.answerNumber : answer.answerNumber?.toNumber?.() ?? null;
  return displayAnswer(question, {
    answerText: answer.answerText,
    answerNumber: number,
    answerBoolean: answer.answerBoolean,
    answerDate: answer.answerDate ? answer.answerDate.toISOString().slice(0, 10) : null,
    answerJson: answer.answerJson,
    isNa: answer.isNa,
    comment: answer.comment,
  });
}
