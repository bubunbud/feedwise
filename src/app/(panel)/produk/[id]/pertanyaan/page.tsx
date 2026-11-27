import { notFound } from "next/navigation";
import { AssignmentBoard, type AssignmentRow } from "@/components/assignment-board";
import { PageHeader } from "@/components/ui";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/session";
import type { QuestionType } from "@/lib/form";

export default async function AssignPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requirePermission("products.write");
  const product = await prisma.product.findFirst({
    where: { id, deletedAt: null },
    include: {
      questions: { orderBy: { order: "asc" }, include: { question: true } },
    },
  });
  if (!product) notFound();
  const bank = await prisma.question.findMany({ where: { deletedAt: null }, orderBy: [{ section: "asc" }, { code: "asc" }] });
  const initial: AssignmentRow[] = product.questions.map((row) => ({
    questionId: row.questionId,
    code: row.question.code,
    type: row.question.type as QuestionType,
    defaultText: row.question.questionText,
    defaultSection: row.question.section,
    isRequired: row.isRequired ?? row.question.isRequired,
    sectionOverride: row.sectionOverride ?? "",
    questionTextOverride: row.questionTextOverride ?? "",
    questionTextOverrideEn: row.questionTextOverrideEn ?? "",
    noteOverride: row.noteOverride ?? "",
    noteOverrideEn: row.noteOverrideEn ?? "",
    deleted: row.question.deletedAt != null,
  }));

  return (
    <div>
      <PageHeader
        title={`Pertanyaan ${product.code}`}
        description="Seret untuk mengurutkan. Override hanya berlaku untuk produk ini, teks di bank tetap utuh."
      />
      <AssignmentBoard
        productId={product.id}
        initial={initial}
        bank={bank.map((item) => ({
          id: item.id,
          code: item.code,
          section: item.section,
          questionText: item.questionText,
          type: item.type as QuestionType,
          isRequired: item.isRequired,
        }))}
      />
    </div>
  );
}
