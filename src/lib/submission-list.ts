import type { Prisma } from "@prisma/client";

const statuses = ["draft", "submitted", "reviewed"] as const;

export function submissionListWhere(input: {
  q?: string;
  status?: string;
  productId?: string;
  userId?: string;
}): Prisma.FeedbackSubmissionWhereInput {
  const q = input.q?.trim();
  const status = statuses.find((item) => item === input.status);
  return {
    ...(input.userId ? { submittedByUserId: input.userId } : {}),
    ...(status ? { status } : {}),
    ...(input.productId ? { productId: input.productId } : {}),
    ...(q
      ? {
          OR: [
            { submissionCode: { contains: q, mode: "insensitive" } },
            { respondentName: { contains: q, mode: "insensitive" } },
            { respondentOrganization: { contains: q, mode: "insensitive" } },
          ],
        }
      : {}),
  };
}
