import { QuestionEditor } from "@/components/question-editor";
import { PageHeader } from "@/components/ui";
import { requirePermission } from "@/lib/session";

export default async function NewQuestionPage() {
  await requirePermission("questions.write");
  return (
    <div>
      <PageHeader title="Pertanyaan baru" />
      <QuestionEditor />
    </div>
  );
}
