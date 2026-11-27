"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { writeAudit } from "@/lib/audit";
import { can, ensureRolePermissions } from "@/lib/access";
import { isPermission, isRole, roleCode } from "@/lib/rbac";
import { currentUser } from "@/lib/session";

function selectedPermissions(formData: FormData) {
  return [...new Set(formData.getAll("permission").map(String).filter(isPermission))];
}

export async function saveRoleAccess(role: string, formData: FormData) {
  const actor = await currentUser();
  if (!actor || !(await can(actor.role, "users.write"))) return { error: "Hanya super admin yang dapat mengatur hak akses." };
  await ensureRolePermissions();
  const existing = await prisma.accessRole.findUnique({ where: { code: role } });
  if (!existing) return { error: "Peran tidak ditemukan." };
  if (existing.locked) return { error: "Peran ini selalu memiliki semua akses." };

  const name = String(formData.get("name") ?? "").trim();
  if (name.length < 2 || name.length > 80) return { error: "Nama peran 2–80 karakter." };
  const keys = selectedPermissions(formData);
  await prisma.$transaction([
    prisma.accessRole.update({ where: { code: role }, data: { name } }),
    prisma.rolePermission.deleteMany({ where: { role } }),
    ...(keys.length ? [prisma.rolePermission.createMany({ data: keys.map((permission) => ({ role, permission })) })] : []),
  ]);
  await writeAudit(actor.id, "update_role_access", "Role", role, { name, permissions: keys });
  revalidatePath("/pengaturan/peran");
  revalidatePath("/pengguna");
  return { ok: true };
}

export async function createRole(formData: FormData) {
  const actor = await currentUser();
  if (!actor || !(await can(actor.role, "users.write"))) return { error: "Hanya super admin yang dapat mengatur hak akses." };
  await ensureRolePermissions();

  const name = String(formData.get("name") ?? "").trim();
  const code = roleCode(String(formData.get("code") ?? ""));
  if (name.length < 2 || name.length > 80) return { error: "Nama peran 2–80 karakter." };
  if (!/^[a-z][a-z0-9_]{1,31}$/.test(code)) return { error: "Kode peran huruf kecil, angka, atau garis bawah, diawali huruf." };
  if (isRole(code)) return { error: "Kode ini dipakai peran bawaan." };

  const taken = await prisma.accessRole.findUnique({ where: { code } });
  if (taken) return { error: "Kode peran sudah dipakai." };

  const keys = selectedPermissions(formData);
  await prisma.$transaction([
    prisma.accessRole.create({ data: { code, name } }),
    ...(keys.length ? [prisma.rolePermission.createMany({ data: keys.map((permission) => ({ role: code, permission })) })] : []),
  ]);
  await writeAudit(actor.id, "create_role", "Role", code, { name, permissions: keys });
  revalidatePath("/pengaturan/peran");
  revalidatePath("/pengguna");
  return { ok: true };
}

export async function deleteRole(code: string) {
  const actor = await currentUser();
  if (!actor || !(await can(actor.role, "users.write"))) return { error: "Hanya super admin yang dapat mengatur hak akses." };
  const existing = await prisma.accessRole.findUnique({ where: { code } });
  if (!existing) return { error: "Peran tidak ditemukan." };
  if (existing.locked || isRole(code)) return { error: "Peran bawaan tidak dapat dihapus." };
  const used = await prisma.user.count({ where: { role: code, deletedAt: null } });
  if (used > 0) return { error: "Peran masih dipakai user. Pindahkan user tersebut lebih dulu." };

  await prisma.$transaction([
    prisma.rolePermission.deleteMany({ where: { role: code } }),
    prisma.accessRole.delete({ where: { code } }),
  ]);
  await writeAudit(actor.id, "delete_role", "Role", code, { name: existing.name });
  revalidatePath("/pengaturan/peran");
  return { ok: true };
}
