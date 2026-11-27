"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { writeAudit } from "@/lib/audit";
import { questionTypes } from "@/lib/form";
import { can } from "@/lib/access";
import { currentUser } from "@/lib/session";

const optionSchema = z.object({
  optionText: z.string().trim().min(1).max(240),
  optionTextEn: z.string().trim().max(240).default(""),
  optionValue: z.string().trim().min(1).max(80),
  hasTextInput: z.boolean(),
});

const questionSchema = z.object({
  code: z
    .string()
    .trim()
    .min(2)
    .max(40)
    .regex(/^[A-Za-z0-9-]+$/, "Kode hanya huruf, angka, dan tanda hubung."),
  section: z.string().trim().min(2).max(80),
  questionText: z.string().trim().min(3).max(1000),
  questionTextEn: z.string().trim().max(1000).default(""),
  description: z.string().trim().max(1000),
  descriptionEn: z.string().trim().max(1000).default(""),
  note: z.string().trim().max(2000),
  noteEn: z.string().trim().max(2000).default(""),
  type: z.enum(questionTypes),
  isRequired: z.boolean(),
  orderHint: z.number().int().min(0).max(9999),
  ratingMin: z.number().int().nullable(),
  ratingMax: z.number().int().nullable(),
  ratingHasNa: z.boolean(),
  ratingHasComment: z.boolean(),
  choiceMaxSelect: z.number().int().positive().nullable(),
  emptyFallback: z.string().trim().max(80),
  options: z.array(optionSchema),
});

export type QuestionInput = z.infer<typeof questionSchema>;

async function guard() {
  const user = await currentUser();
  if (!user || !(await can(user.role, "questions.write"))) {
    return null;
  }
  return user;
}

function configFor(input: QuestionInput) {
  const choice = input.type === "single_choice" || input.type === "multiple_choice";
  return {
    ratingMin: input.type === "rating" ? (input.ratingMin ?? 1) : null,
    ratingMax: input.type === "rating" ? (input.ratingMax ?? 5) : null,
    ratingHasNa: input.type === "rating" ? input.ratingHasNa : false,
    ratingHasComment: input.type === "rating" ? input.ratingHasComment : false,
    choiceMaxSelect: input.type === "multiple_choice" ? input.choiceMaxSelect : null,
    emptyFallback: input.type === "single_choice" ? input.emptyFallback || null : null,
    options: choice ? input.options : [],
  };
}

export async function saveQuestion(input: QuestionInput, id?: string) {
  const user = await guard();
  if (!user) return { error: "Anda tidak memiliki izin mengubah bank pertanyaan." };
  const parsed = questionSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Data pertanyaan tidak valid." };
  const data = parsed.data;
  const config = configFor(data);
  if ((data.type === "single_choice" || data.type === "multiple_choice") && config.options.length < 2) {
    return { error: "Pilihan jawaban minimal dua." };
  }
  if (data.type === "rating" && config.ratingMin != null && config.ratingMax != null && config.ratingMin >= config.ratingMax) {
    return { error: "Nilai minimum rating harus lebih kecil dari maksimum." };
  }

  const code = data.code.toUpperCase();
  const duplicate = await prisma.question.findFirst({
    where: { code, deletedAt: null, NOT: id ? { id } : undefined },
  });
  if (duplicate) return { error: "Kode pertanyaan sudah dipakai." };

  const payload = {
    code,
    section: data.section,
    questionText: data.questionText,
    questionTextEn: data.questionTextEn || null,
    description: data.description || null,
    descriptionEn: data.descriptionEn || null,
    note: data.note || null,
    noteEn: data.noteEn || null,
    type: data.type,
    isRequired: data.isRequired,
    orderHint: data.orderHint,
    ratingMin: config.ratingMin,
    ratingMax: config.ratingMax,
    ratingHasNa: config.ratingHasNa,
    ratingHasComment: config.ratingHasComment,
    choiceMaxSelect: config.choiceMaxSelect,
    emptyFallback: config.emptyFallback,
  };

  const saved = await prisma.$transaction(async (tx) => {
    const question = id
      ? await tx.question.update({ where: { id }, data: payload })
      : await tx.question.create({ data: { ...payload, createdById: user.id } });
    await tx.questionOption.deleteMany({ where: { questionId: question.id } });
    if (config.options.length) {
      await tx.questionOption.createMany({
        data: config.options.map((option, index) => ({
          questionId: question.id,
          optionText: option.optionText,
          optionTextEn: option.optionTextEn || null,
          optionValue: option.optionValue,
          hasTextInput: option.hasTextInput,
          order: index + 1,
        })),
      });
    }
    return question;
  });

  await writeAudit(user.id, id ? "update_question" : "create_question", "Question", saved.id, { code });
  revalidatePath("/pertanyaan");
  redirect(`/pertanyaan/${saved.id}`);
}

export async function deleteQuestion(id: string) {
  const user = await guard();
  if (!user) redirect("/tidak-diizinkan");
  await prisma.question.update({ where: { id }, data: { deletedAt: new Date() } });
  await writeAudit(user.id, "delete_question", "Question", id);
  revalidatePath("/pertanyaan");
  redirect("/pertanyaan");
}
