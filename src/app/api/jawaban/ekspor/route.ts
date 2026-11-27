import { auth } from "@/auth";
import { can } from "@/lib/access";
import { feedbackListWorkbook, type FeedbackExportSubmission } from "@/lib/feedback-export";
import { prisma } from "@/lib/prisma";
import { submissionListWhere } from "@/lib/submission-list";
import type { AssignmentSource } from "@/lib/form";

export async function GET(request: Request) {
  const session = await auth();
  if (!session?.user || !(await can(session.user.role, "menu.feedback"))) {
    return new Response("Tidak diizinkan", { status: 401 });
  }
  const url = new URL(request.url);
  const seesAll = await can(session.user.role, "submissions.read.all");
  const includeInternal = await can(session.user.role, "submissions.review");
  const submissions = await prisma.feedbackSubmission.findMany({
    where: submissionListWhere({
      q: url.searchParams.get("q") ?? undefined,
      status: url.searchParams.get("status") ?? undefined,
      productId: url.searchParams.get("produk") ?? undefined,
      userId: seesAll ? undefined : session.user.id,
    }),
    include: {
      product: {
        include: {
          questions: {
            orderBy: { order: "asc" },
            include: { question: { include: { options: { orderBy: { order: "asc" } } } } },
          },
        },
      },
      submittedBy: { select: { name: true } },
      answers: { include: { question: { include: { options: { orderBy: { order: "asc" } } } } } },
      attachments: { select: { fileType: true } },
    },
    orderBy: { createdAt: "desc" },
  });
  const buffer = await feedbackListWorkbook(
    submissions.map((submission) => ({
      ...submission,
      product: { ...submission.product, questions: submission.product.questions as AssignmentSource[] },
    })) as FeedbackExportSubmission[],
    includeInternal,
  );
  return new Response(buffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": "attachment; filename=feedwise-list-feedback.xlsx",
    },
  });
}
