import { notFound } from "next/navigation";
import { FeedbackForm } from "@/components/feedback-form";
import { emptyValues, localizeForm } from "@/lib/form";
import { formLang, formLanguageEnabled } from "@/lib/form-language";
import { loadProductForm } from "@/lib/queries";
import { requireUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";

export default async function PreviewPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ lang?: string }>;
}) {
  const { id } = await params;
  const filters = await searchParams;
  const lang = formLang(filters.lang);
  await requireUser();
  const product = await prisma.product.findFirst({ where: { id, deletedAt: null } });
  if (!product) notFound();
  const loaded = await loadProductForm(product.code);
  if (!loaded) notFound();
  const values = emptyValues();
  for (const question of loaded.questions) values.answers[question.questionId] = values.answers[question.questionId] ?? { text: "", number: "", bool: false, date: "", choices: [], other: "", na: false, comment: "" };
  return (
    <FeedbackForm
      product={loaded.product}
      questions={localizeForm(loaded.questions, lang)}
      initial={values}
      preview
      lang={lang}
      languageLinks={
        formLanguageEnabled
          ? { id: `/produk/${product.id}/pratinjau`, en: `/produk/${product.id}/pratinjau?lang=en` }
          : undefined
      }
    />
  );
}
