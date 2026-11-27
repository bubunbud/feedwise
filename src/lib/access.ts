import { cache } from "react";
import { prisma } from "@/lib/prisma";
import { defaultPermissions, isPermission, isRole, permissionCatalog, roleLabel, type Permission, type Role } from "@/lib/rbac";

let seeded = false;

export async function ensureRolePermissions() {
  if (seeded) return;
  await prisma.accessRole.createMany({
    data: (["super_admin", "admin", "sales", "viewer"] as Role[]).map((role) => ({
      code: role,
      name: roleLabel[role],
      locked: role === "super_admin",
    })),
    skipDuplicates: true,
  });
  const count = await prisma.rolePermission.count();
  if (count === 0) {
    const data = (["super_admin", "admin", "sales", "viewer"] as Role[]).flatMap((role) =>
      defaultPermissions(role).map((permission) => ({ role, permission })),
    );
    await prisma.rolePermission.createMany({ data, skipDuplicates: true });
  }
  seeded = true;
}

export const permissionsFor = cache(async (role: string | null | undefined): Promise<Permission[]> => {
  if (!role) return [];
  if (role === "super_admin") return permissionCatalog.map((item) => item.key);
  await ensureRolePermissions();
  const rows = await prisma.rolePermission.findMany({ where: { role }, select: { permission: true } });
  if (rows.length === 0 && isRole(role)) return defaultPermissions(role);
  return rows.map((row) => row.permission).filter(isPermission);
});

export async function can(role: string | null | undefined, permission: Permission) {
  const granted = await permissionsFor(role);
  return granted.includes(permission);
}
