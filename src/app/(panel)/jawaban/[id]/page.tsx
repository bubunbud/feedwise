import { notFound } from "next/navigation";
import { reviewSubmission } from "@/actions/submissions";
import { Badge, Button, LinkButton, PageHeader, Select, Textarea } from "@/components/ui";
import { PrintPdfButton } from "@/components/print-pdf-button";
import { canResumeDraft, draftResumeHref, productAcceptsFeedback } from "@/lib/draft";
import { countryLabel } from "@/lib/countries";
import { answerLabel } from "@/lib/report";
import { resolveForm, type AssignmentSource, type QuestionType } from "@/lib/form";
import { formatDate, methodLabel, statusLabel } from "@/lib/labels";
import { prisma } from "@/lib/prisma";
import { can } from "@/lib/access";
import { requireUser } from "@/lib/session";

export default async function SubmissionDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();
  const submission = await prisma.feedbackSubmission.findUnique({
    where: { id },
    include: {
      product: { include: { questions: { orderBy: { order: "asc" }, include: { question: { include: { options: true } } } } } },
      submittedBy: true,
      answers: true,
      attachments: true,
    },
  });
  if (!submission) notFound();
  if (!(await can(user.role, "submissions.read.all")) && submission.submittedByUserId !== user.id) notFound();

  const questions = resolveForm(submission.product.questions as AssignmentSource[]);
  const answerByQuestion = new Map(submission.answers.map((answer) => [answer.questionId, answer]));
  const resume =
    canResumeDraft({
      status: submission.status,
      submittedByUserId: submission.submittedByUserId,
      userId: user.id,
      canFill: await can(user.role, "submissions.fill"),
      canReview: await can(user.role, "submissions.review"),
    });
  const acceptsFeedback = productAcceptsFeedback(submission.product);

  return (
    <div className="max-w-3xl">
      <PageHeader
        title={submission.submissionCode}
        description={`${submission.product.code} · ${methodLabel[submission.submissionMethod]} · ${formatDate(submission.submissionDate)}`}
        action={
          <div className="flex gap-2">
            <PrintPdfButton href={`/api/jawaban/${submission.id}/pdf?cetak=1`} />
            <a className="inline-flex h-10 items-center rounded-lg border border-[#d9e2ef] bg-white px-3 text-sm font-medium text-[#12306c] hover:bg-[#f7f9fd]" href={`/api/jawaban/${submission.id}/pdf`}>
              Unduh PDF
            </a>
          </div>
        }
      />
      <div className="mb-4">
        <Badge tone={submission.status === "reviewed" ? "good" : submission.status === "draft" ? "warn" : "neutral"}>
          {statusLabel[submission.status]}
        </Badge>
      </div>
      {resume ? (
        <section className="mb-4 rounded-2xl border border-[#efe4b0] bg-[#fff5db] p-4 shadow-[0_8px_24px_rgba(18,48,108,0.06)]">
          <h2 className="font-medium">Lanjutkan pengisian</h2>
          {acceptsFeedback ? (
            <>
              <p className="mt-1 text-sm text-[#5c6b84]">Draf ini belum dikirim. Buka form untuk melanjutkan isian yang sudah tersimpan.</p>
              <div className="mt-3">
                <LinkButton href={draftResumeHref(submission.product.code, submission.resumeToken)} variant="primary">
                  Lanjutkan pengisian
                </LinkButton>
              </div>
            </>
          ) : (
            <p className="mt-1 text-sm text-[#5c6b84]">Produk ini tidak lagi menerima isian, jadi draf tidak bisa dilanjutkan.</p>
          )}
        </section>
      ) : null}
      <section className="space-y-1 rounded-2xl border border-[#e6eef8] bg-white p-4 text-sm shadow-[0_8px_24px_rgba(18,48,108,0.06)]">
        <h2 className="font-medium">Responden</h2>
        <p>
          {submission.respondentOrganization || "—"} · {submission.respondentCity || "—"}
          {submission.respondentCountry ? ` · ${countryLabel(submission.respondentCountry)}` : ""}
        </p>
        <p>
          {submission.respondentName || "—"} · {submission.respondentPosition || "—"}
        </p>
        <p>{submission.respondentPhone || "—"}</p>
        {submission.submittedBy ? <p className="text-[#8aa0b8]">Dikumpulkan oleh {submission.submittedBy.name}</p> : null}
      </section>
      <section className="mt-4 space-y-4 rounded-2xl border border-[#e6eef8] bg-white p-4 shadow-[0_8px_24px_rgba(18,48,108,0.06)]">
        {questions.map((question) => {
          const answer = answerByQuestion.get(question.questionId);
          return (
            <div key={question.questionId} className="border-t border-[#eef3f8] pt-3 first:border-0 first:pt-0">
              <p className="text-xs text-[#8aa0b8]">{question.section}</p>
              <p className="text-sm font-medium">{question.text}</p>
              <p className="text-sm">
                {answer
                  ? answerLabel(
                      { type: question.type as QuestionType, options: question.options },
                      answer,
                    )
                  : "—"}
              </p>
              {answer?.comment && question.type === "rating" ? <p className="text-xs text-[#8aa0b8]">Catatan: {answer.comment}</p> : null}
            </div>
          );
        })}
      </section>
      {submission.attachments.length ? (
        <section className="mt-4 flex gap-4">
          {submission.attachments.map((file) => (
            <a key={file.id} href={`/api/berkas/lampiran/${file.id}`} className="text-sm font-medium text-[#1e4e9c]">
              {file.fileType === "signature" ? "Tanda tangan" : file.fileType === "stamp" ? "Cap" : file.fileName}
            </a>
          ))}
        </section>
      ) : null}
      {(await can(user.role, "submissions.review")) ? (
        <form action={reviewSubmission.bind(null, submission.id)} className="mt-4 space-y-3 rounded-2xl border border-[#e6eef8] bg-white p-4 shadow-[0_8px_24px_rgba(18,48,108,0.06)]">
          <h2 className="font-medium">Tinjauan internal</h2>
          <Select name="status" defaultValue={submission.status}>
            <option value="draft">{statusLabel.draft}</option>
            <option value="submitted">{statusLabel.submitted}</option>
            <option value="reviewed">{statusLabel.reviewed}</option>
          </Select>
          <Textarea name="internalNote" defaultValue={submission.internalNote ?? ""} placeholder="Catatan internal" />
          <Button type="submit">Simpan tinjauan</Button>
        </form>
      ) : null}
    </div>
  );
}
