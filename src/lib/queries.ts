import { prisma } from "@/lib/prisma";
import { resolveForm, type AssignmentSource } from "@/lib/form";

const questionInclude = {
  options: { orderBy: { order: "asc" as const } },
};

export async function loadProductForm(code: string) {
  const product = await prisma.product.findFirst({
    where: { code, deletedAt: null },
    include: {
      questions: {
        orderBy: { order: "asc" },
        include: { question: { include: questionInclude } },
      },
    },
  });
  if (!product) return null;
  const questions = resolveForm(product.questions as AssignmentSource[]);
  return { product, questions };
}

export async function loadActiveQuestions() {
  return prisma.question.findMany({
    where: { deletedAt: null },
    include: { options: { orderBy: { order: "asc" } }, assignments: { select: { id: true } } },
    orderBy: [{ section: "asc" }, { orderHint: "asc" }, { code: "asc" }],
  });
}
