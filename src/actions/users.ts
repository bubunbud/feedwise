"use server";

import { revalidatePath } from "next/cache";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { writeAudit } from "@/lib/audit";
import { currentUser } from "@/lib/session";
import { can, ensureRolePermissions } from "@/lib/access";

const userSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email("Email tidak valid."),
  role: z.string().trim().min(1, "Peran wajib dipilih."),
  password: z.string().min(8, "Kata sandi minimal 8 karakter.").or(z.literal("")),
  isActive: z.boolean(),
});

export async function saveUser(id: string | null, formData: FormData) {
  const actor = await currentUser();
  if (!actor || !(await can(actor.role, "users.write"))) return { error: "Hanya super admin yang dapat mengelola pengguna." };
  const parsed = userSchema.safeParse({
    name: String(formData.get("name") ?? ""),
    email: String(formData.get("email") ?? "").toLowerCase(),
    role: String(formData.get("role") ?? ""),
    password: String(formData.get("password") ?? ""),
    isActive: formData.get("isActive") === "on",
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Data pengguna tidak valid." };
  if (!id && !parsed.data.password) return { error: "Kata sandi wajib diisi untuk pengguna baru." };
  await ensureRolePermissions();
  const roleRow = await prisma.accessRole.findUnique({ where: { code: parsed.data.role } });
  if (!roleRow) return { error: "Peran tidak dikenal." };

  const emailOwner = await prisma.user.findFirst({
    where: { email: parsed.data.email, NOT: id ? { id } : undefined },
  });
  if (emailOwner) return { error: "Email sudah dipakai." };
  if (id === actor.id && !parsed.data.isActive) return { error: "Anda tidak dapat menonaktifkan akun sendiri." };
  if (id) {
    const existing = await prisma.user.findFirst({ where: { id, deletedAt: null } });
    if (!existing) return { error: "Pengguna tidak ditemukan." };
  }

  const passwordHash = parsed.data.password ? await bcrypt.hash(parsed.data.password, 10) : undefined;
  const saved = id
    ? await prisma.user.update({
        where: { id },
        data: {
          name: parsed.data.name,
          email: parsed.data.email,
          role: parsed.data.role,
          isActive: parsed.data.isActive,
          ...(passwordHash ? { passwordHash } : {}),
        },
      })
    : await prisma.user.create({
        data: {
          name: parsed.data.name,
          email: parsed.data.email,
          role: parsed.data.role,
          isActive: parsed.data.isActive,
          passwordHash: passwordHash!,
        },
      });

  await writeAudit(actor.id, id ? "update_user" : "create_user", "User", saved.id, {
    email: saved.email,
    role: saved.role,
  });
  revalidatePath("/pengguna");
  return { ok: true };
}

export async function deleteUser(id: string) {
  const actor = await currentUser();
  if (!actor || !(await can(actor.role, "users.write"))) return { error: "Hanya super admin yang dapat mengelola pengguna." };
  if (id === actor.id) return { error: "Anda tidak dapat menghapus akun sendiri." };

  const existing = await prisma.user.findFirst({ where: { id, deletedAt: null } });
  if (!existing) return { error: "Pengguna tidak ditemukan." };
  if (existing.role === "super_admin") {
    const others = await prisma.user.count({ where: { role: "super_admin", deletedAt: null, NOT: { id } } });
    if (others === 0) return { error: "Super admin terakhir tidak dapat dihapus." };
  }

  await prisma.user.update({
    where: { id },
    data: {
      deletedAt: new Date(),
      isActive: false,
      email: `arsip.${id}@dihapus.local`,
    },
  });
  await writeAudit(actor.id, "delete_user", "User", id, { email: existing.email, role: existing.role });
  revalidatePath("/pengguna");
  return { ok: true };
}
