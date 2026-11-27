import { notFound } from "next/navigation";
import { FeedbackForm } from "@/components/feedback-form";
import { localizeForm } from "@/lib/form";
import { formLang, formLanguageEnabled } from "@/lib/form-language";
import { prefillValues } from "@/lib/prefill";
import { loadProductForm } from "@/lib/queries";
import { prisma } from "@/lib/prisma";

export default async function PublicFormPage({
  params,
  searchParams,
}: {
  params: Promise<{ code: string }>;
  searchParams: Promise<{ draf?: string; lang?: string }>;
}) {
  const { code } = await params;
  const { draf, lang: requested } = await searchParams;
  const lang = formLang(requested);
  const loaded = await loadProductForm(code);
  if (!loaded || !loaded.product.isActive) notFound();
  const draft = draf
    ? await prisma.feedbackSubmission.findUnique({
        where: { resumeToken: draf },
        include: { answers: true },
      })
    : null;
  const initial = prefillValues(loaded.questions, draft && draft.productId === loaded.product.id ? draft : null);
  const draftQuery = draf ? `draf=${draf}` : "";
  const withQuery = (language: string) => {
    const params = [draftQuery, language].filter(Boolean).join("&");
    return params ? `/f/${code}?${params}` : `/f/${code}`;
  };
  return (
    <FeedbackForm
      product={loaded.product}
      questions={localizeForm(loaded.questions, lang)}
      initial={initial}
      resumeToken={draft?.resumeToken}
      lang={lang}
      homeHref={lang === "en" ? "/?lang=en" : "/"}
      languageLinks={formLanguageEnabled ? { id: withQuery(""), en: withQuery("lang=en") } : undefined}
    />
  );
}
