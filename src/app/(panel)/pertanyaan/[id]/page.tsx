import { notFound } from "next/navigation";
import { deleteQuestion } from "@/actions/questions";
import { QuestionEditor } from "@/components/question-editor";
import { Button, PageHeader } from "@/components/ui";
import type { QuestionInput } from "@/actions/questions";
import { prisma } from "@/lib/prisma";
import { can } from "@/lib/access";
import { requireUser } from "@/lib/session";

export default async function QuestionDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();
  const question = await prisma.question.findFirst({
    where: { id, deletedAt: null },
    include: { options: { orderBy: { order: "asc" } }, assignments: { include: { product: true } } },
  });
  if (!question) notFound();
  const initial: QuestionInput = {
    code: question.code,
    section: question.section,
    questionText: question.questionText,
    questionTextEn: question.questionTextEn ?? "",
    description: question.description ?? "",
    descriptionEn: question.descriptionEn ?? "",
    note: question.note ?? "",
    noteEn: question.noteEn ?? "",
    type: question.type,
    isRequired: question.isRequired,
    orderHint: question.orderHint,
    ratingMin: question.ratingMin,
    ratingMax: question.ratingMax,
    ratingHasNa: question.ratingHasNa,
    ratingHasComment: question.ratingHasComment,
    choiceMaxSelect: question.choiceMaxSelect,
    emptyFallback: question.emptyFallback ?? "",
    options: question.options.map((option) => ({
      optionText: option.optionText,
      optionTextEn: option.optionTextEn ?? "",
      optionValue: option.optionValue,
      hasTextInput: option.hasTextInput,
    })),
  };

  return (
    <div>
      <PageHeader title={question.code} description={`Dipakai oleh ${question.assignments.map((item) => item.product.code).join(", ") || "belum ada produk"}`} />
      {(await can(user.role, "questions.write")) ? (
        <>
          <QuestionEditor id={question.id} initial={initial} />
          <form action={deleteQuestion.bind(null, question.id)} className="mt-6">
            <Button type="submit" variant="danger">
              Arsipkan pertanyaan
            </Button>
          </form>
        </>
      ) : (
        <p className="text-sm">{question.questionText}</p>
      )}
    </div>
  );
}
