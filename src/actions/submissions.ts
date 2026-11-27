"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { writeAudit } from "@/lib/audit";
import { localizeForm, resolveForm, validateSubmission, type AssignmentSource, type FormValues } from "@/lib/form";
import { isCountryCode } from "@/lib/countries";
import { formLang } from "@/lib/form-language";
import { can } from "@/lib/access";
import { currentUser } from "@/lib/session";
import { saveDataUrl } from "@/lib/storage";

type Intent = "draft" | "submit";

async function nextSubmissionCode() {
  const year = new Date().getFullYear();
  const prefix = `FBK-${year}-`;
  const latest = await prisma.feedbackSubmission.findFirst({
    where: { submissionCode: { startsWith: prefix } },
    orderBy: { submissionCode: "desc" },
    select: { submissionCode: true },
  });
  const current = latest ? Number(latest.submissionCode.slice(prefix.length)) : 0;
  return `${prefix}${String(current + 1).padStart(6, "0")}`;
}

export async function saveFeedback(input: {
  productCode: string;
  intent: Intent;
  values: FormValues;
  resumeToken?: string;
  lang?: string;
}) {
  const user = await currentUser();
  const product = await prisma.product.findFirst({
    where: { code: input.productCode, deletedAt: null },
    include: {
      questions: {
        orderBy: { order: "asc" },
        include: { question: { include: { options: { orderBy: { order: "asc" } } } } },
      },
    },
  });
  if (!product || !product.isActive) return { ok: false as const, errors: ["Produk ini tidak menerima feedback."] };

  const lang = formLang(input.lang);
  const questions = localizeForm(resolveForm(product.questions as AssignmentSource[]), lang);
  const checked = validateSubmission(questions, input.values, input.intent, lang);
  if (!checked.ok) return { ok: false as const, errors: checked.errors };

  const existing = input.resumeToken
    ? await prisma.feedbackSubmission.findUnique({ where: { resumeToken: input.resumeToken } })
    : null;

  if (existing && existing.productId !== product.id) {
    return { ok: false as const, errors: ["Draf ini bukan untuk produk yang sedang dibuka."] };
  }
  if (existing && existing.status !== "draft") {
    const reviewer = user && (await can(user.role, "submissions.review"));
    if (!reviewer) return { ok: false as const, errors: ["Jawaban ini sudah komplit dan tidak bisa diubah."] };
  }
  if (existing?.submittedByUserId && user && existing.submittedByUserId !== user.id && !(await can(user.role, "submissions.review"))) {
    return { ok: false as const, errors: ["Draf ini milik pengguna lain."] };
  }

  const method = user && (await can(user.role, "submissions.fill")) ? "sales_interview" : "direct_customer";
  const submissionDate = input.values.date ? new Date(input.values.date) : new Date();
  const identity = {
    respondentName: input.values.contact.trim(),
    respondentOrganization: input.values.organization.trim() || null,
    respondentCity: input.values.city.trim() || null,
    respondentCountry: isCountryCode(input.values.country) ? input.values.country.trim().toUpperCase() : null,
    respondentPosition: input.values.position.trim() || null,
    respondentPhone: input.values.phone.trim() || null,
    submissionDate,
    signatureDate: input.values.signatureDate ? new Date(input.values.signatureDate) : submissionDate,
    status: input.intent === "submit" ? "submitted" : "draft",
    submittedAt: input.intent === "submit" ? new Date() : null,
    submissionMethod: existing?.submissionMethod ?? method,
    submittedByUserId: existing?.submittedByUserId ?? user?.id ?? null,
  } as const;

  const saved = await prisma.$transaction(async (tx) => {
    const submission = existing
      ? await tx.feedbackSubmission.update({ where: { id: existing.id }, data: identity })
      : await tx.feedbackSubmission.create({
          data: {
            ...identity,
            productId: product.id,
            submissionCode: await nextSubmissionCode(),
            resumeToken: crypto.randomUUID(),
          },
        });

    await tx.feedbackAnswer.deleteMany({ where: { submissionId: submission.id } });
    if (checked.answers.length) {
      await tx.feedbackAnswer.createMany({
        data: checked.answers.map((answer) => ({
          submissionId: submission.id,
          questionId: answer.questionId,
          answerText: answer.answerText,
          answerNumber: answer.answerNumber,
          answerBoolean: answer.answerBoolean,
          answerDate: answer.answerDate ? new Date(answer.answerDate) : null,
          answerJson: answer.answerJson ?? undefined,
          isNa: answer.isNa,
          comment: answer.comment,
        })),
      });
    }
    return submission;
  });

  await replaceImageAttachment(saved.id, "signature", input.values.signature, user?.id ?? null);
  await replaceImageAttachment(saved.id, "stamp", input.values.stamp, user?.id ?? null);

  if (user) {
    await writeAudit(user.id, input.intent === "submit" ? "submit_feedback" : "save_draft", "Submission", saved.id, {
      code: saved.submissionCode,
    });
  }

  revalidatePath("/jawaban");
  revalidatePath("/");
  const language = lang === "en" ? "&lang=en" : "";
  const href =
    input.intent === "submit"
      ? `/f/${product.code}/selesai?kode=${saved.submissionCode}${language}`
      : `/f/${product.code}?draf=${saved.resumeToken}${language}`;
  return { ok: true as const, href, code: saved.submissionCode, resumeToken: saved.resumeToken };
}

async function replaceImageAttachment(
  submissionId: string,
  fileType: "signature" | "stamp",
  dataUrl: string,
  userId: string | null,
) {
  if (!dataUrl) return;
  if (!dataUrl.startsWith("data:image/")) return;
  const stored = await saveDataUrl(dataUrl, `jawaban/${submissionId}`, fileType);
  await prisma.feedbackAttachment.deleteMany({ where: { submissionId, fileType } });
  await prisma.feedbackAttachment.create({
    data: {
      submissionId,
      fileType,
      fileName: stored.fileName,
      filePath: stored.relativePath,
      fileSize: stored.size,
      mimeType: stored.mime,
      uploadedById: userId,
    },
  });
}

export async function reviewSubmission(id: string, formData: FormData) {
  const user = await currentUser();
  if (!user || !(await can(user.role, "submissions.review"))) redirect("/tidak-diizinkan");
  const status = String(formData.get("status") ?? "");
  if (status !== "submitted" && status !== "reviewed" && status !== "draft") redirect(`/jawaban/${id}`);
  await prisma.feedbackSubmission.update({
    where: { id },
    data: {
      status,
      internalNote: String(formData.get("internalNote") ?? "").trim() || null,
    },
  });
  await writeAudit(user.id, "review_submission", "Submission", id, { status });
  revalidatePath(`/jawaban/${id}`);
  revalidatePath("/jawaban");
  redirect(`/jawaban/${id}`);
}
