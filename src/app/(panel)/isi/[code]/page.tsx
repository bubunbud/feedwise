import { notFound } from "next/navigation";
import { FeedbackForm } from "@/components/feedback-form";
import { prefillValues } from "@/lib/prefill";
import { loadProductForm } from "@/lib/queries";
import { requirePermission } from "@/lib/session";

export default async function SalesFormPage({ params }: { params: Promise<{ code: string }> }) {
  await requirePermission("submissions.fill");
  const { code } = await params;
  const loaded = await loadProductForm(code);
  if (!loaded || !loaded.product.isActive) notFound();
  return (
    <FeedbackForm product={loaded.product} questions={loaded.questions} initial={prefillValues(loaded.questions)} />
  );
}
