import { notFound } from "next/navigation";
import { RoleForm } from "@/components/role-form";
import { PageHeader } from "@/components/ui";
import { prisma } from "@/lib/prisma";
import { ensureRolePermissions } from "@/lib/access";
import { isPermission } from "@/lib/rbac";
import { requirePermission } from "@/lib/session";

export default async function EditRolePage({ params }: { params: Promise<{ code: string }> }) {
  await requirePermission("users.write");
  await ensureRolePermissions();
  const { code } = await params;
  const role = await prisma.accessRole.findUnique({ where: { code } });
  if (!role || role.locked) notFound();
  const granted = await prisma.rolePermission.findMany({ where: { role: code }, select: { permission: true } });

  return (
    <div>
      <PageHeader title="Ubah role" description={role.code} />
      <RoleForm role={role.code} name={role.name} granted={granted.map((item) => item.permission).filter(isPermission)} />
    </div>
  );
}
