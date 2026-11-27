import { auth } from "@/auth";
import { can } from "@/lib/access";
import { prisma } from "@/lib/prisma";
import { resolveForm, type AssignmentSource } from "@/lib/form";
import { buildSubmissionPdf } from "@/lib/submission-pdf";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) return new Response("Tidak diizinkan", { status: 401 });
  const { id } = await context.params;
  const inline = new URL(request.url).searchParams.get("cetak") === "1";
  const submission = await prisma.feedbackSubmission.findUnique({
    where: { id },
    include: {
      product: { include: { questions: { orderBy: { order: "asc" }, include: { question: { include: { options: true } } } } } },
      answers: true,
      attachments: true,
    },
  });
  if (!submission) return new Response("Tidak ditemukan", { status: 404 });
  if (!(await can(session.user.role, "submissions.read.all")) && submission.submittedByUserId !== session.user.id) {
    return new Response("Tidak diizinkan", { status: 403 });
  }

  const bytes = await buildSubmissionPdf({
    submissionCode: submission.submissionCode,
    submissionDate: submission.submissionDate,
    signatureDate: submission.signatureDate,
    respondentName: submission.respondentName,
    respondentOrganization: submission.respondentOrganization,
    respondentCity: submission.respondentCity,
    respondentCountry: submission.respondentCountry,
    respondentPosition: submission.respondentPosition,
    respondentPhone: submission.respondentPhone,
    product: {
      code: submission.product.code,
      name: submission.product.name,
      description: submission.product.description,
    },
    questions: resolveForm(submission.product.questions as AssignmentSource[]),
    answers: submission.answers,
    attachments: submission.attachments.map((file) => ({
      fileType: file.fileType,
      filePath: file.filePath,
      mimeType: file.mimeType,
    })),
  });

  return new Response(Buffer.from(bytes), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `${inline ? "inline" : "attachment"}; filename=${submission.submissionCode}.pdf`,
    },
  });
}
