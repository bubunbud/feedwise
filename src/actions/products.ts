"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { writeAudit } from "@/lib/audit";
import { can } from "@/lib/access";
import { formLanguageEnabled } from "@/lib/form-language";
import { currentUser } from "@/lib/session";
import { saveUpload } from "@/lib/storage";

const productSchema = z.object({
  code: z
    .string()
    .trim()
    .min(2)
    .max(40)
    .regex(/^[A-Za-z0-9-]+$/, "Kode hanya huruf, angka, dan tanda hubung."),
  name: z.string().trim().min(2).max(160),
  category: z.string().trim().min(2).max(80),
  description: z.string().trim().min(2).max(4000),
  descriptionEn: z.string().trim().max(4000).default(""),
  isActive: z.boolean(),
});

const assignmentSchema = z.object({
  questionId: z.string().uuid(),
  isRequired: z.boolean(),
  sectionOverride: z.string().trim().max(80),
  questionTextOverride: z.string().trim().max(1000),
  questionTextOverrideEn: z.string().trim().max(1000).default(""),
  noteOverride: z.string().trim().max(2000),
  noteOverrideEn: z.string().trim().max(2000).default(""),
});

async function guard() {
  const user = await currentUser();
  if (!user || !(await can(user.role, "products.write"))) return null;
  return user;
}

export async function saveProduct(id: string | null, formData: FormData) {
  const user = await guard();
  if (!user) return { error: "Anda tidak memiliki izin mengubah produk." };
  const parsed = productSchema.safeParse({
    code: String(formData.get("code") ?? ""),
    name: String(formData.get("name") ?? ""),
    category: String(formData.get("category") ?? ""),
    description: String(formData.get("description") ?? ""),
    descriptionEn: String(formData.get("descriptionEn") ?? ""),
    isActive: formData.get("isActive") === "on",
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Data produk tidak valid." };

  const code = parsed.data.code.toUpperCase();
  const duplicate = await prisma.product.findFirst({
    where: { code, deletedAt: null, NOT: id ? { id } : undefined },
  });
  if (duplicate) return { error: "Kode produk sudah dipakai." };

  const data = {
    ...parsed.data,
    code,
    descriptionEn: formLanguageEnabled ? parsed.data.descriptionEn || null : undefined,
  };
  const saved = id
    ? await prisma.product.update({
        where: { id },
        data,
      })
    : await prisma.product.create({
        data: { ...data, descriptionEn: data.descriptionEn ?? null, createdById: user.id },
      });

  const image = formData.get("image");
  if (image instanceof File && image.size > 0) {
    try {
      const stored = await saveUpload(image, "produk", saved.id);
      if (stored) {
        await prisma.product.update({ where: { id: saved.id }, data: { imageUrl: stored.relativePath } });
      }
    } catch (error) {
      return { error: error instanceof Error ? error.message : "Gambar gagal disimpan." };
    }
  }

  await writeAudit(user.id, id ? "update_product" : "create_product", "Product", saved.id, { code });
  revalidatePath("/produk");
  redirect(`/produk/${saved.id}`);
}

export async function deleteProduct(id: string) {
  const user = await guard();
  if (!user) redirect("/tidak-diizinkan");
  await prisma.product.update({ where: { id }, data: { deletedAt: new Date(), isActive: false } });
  await writeAudit(user.id, "delete_product", "Product", id);
  revalidatePath("/produk");
  redirect("/produk");
}

export async function saveAssignments(productId: string, rows: z.infer<typeof assignmentSchema>[]) {
  const user = await guard();
  if (!user) return { error: "Anda tidak memiliki izin." };
  const parsed = z.array(assignmentSchema).safeParse(rows);
  if (!parsed.success) return { error: "Susunan pertanyaan tidak valid." };
  const ids = parsed.data.map((row) => row.questionId);
  if (new Set(ids).size !== ids.length) return { error: "Ada pertanyaan yang di-assign dua kali." };

  const questions = await prisma.question.findMany({
    where: { id: { in: ids } },
    select: { id: true, code: true, deletedAt: true },
  });
  const alive = new Set(questions.filter((question) => !question.deletedAt).map((question) => question.id));
  const kept = parsed.data.filter((row) => alive.has(row.questionId));
  const removed = parsed.data
    .filter((row) => !alive.has(row.questionId))
    .map((row) => questions.find((question) => question.id === row.questionId)?.code ?? "pertanyaan yang sudah dihapus");

  await prisma.$transaction(async (tx) => {
    await tx.productQuestion.deleteMany({ where: { productId } });
    if (kept.length) {
      await tx.productQuestion.createMany({
        data: kept.map((row, index) => ({
          productId,
          questionId: row.questionId,
          order: index + 1,
          isRequired: row.isRequired,
          sectionOverride: row.sectionOverride || null,
          questionTextOverride: row.questionTextOverride || null,
          questionTextOverrideEn: row.questionTextOverrideEn || null,
          noteOverride: row.noteOverride || null,
          noteOverrideEn: row.noteOverrideEn || null,
        })),
      });
    }
  });

  await writeAudit(user.id, "assign_questions", "Product", productId, { count: kept.length, removed });
  revalidatePath(`/produk/${productId}/pertanyaan`);
  revalidatePath("/f");
  return { ok: true as const, removed };
}
