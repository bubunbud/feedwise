import { UserForm } from "@/components/user-form";
import { PageHeader } from "@/components/ui";
import { prisma } from "@/lib/prisma";
import { ensureRolePermissions } from "@/lib/access";
import { requirePermission } from "@/lib/session";

export default async function NewUserPage() {
  await requirePermission("users.write");
  await ensureRolePermissions();
  const roles = await prisma.accessRole.findMany({ orderBy: { name: "asc" } });
  return (
    <div>
      <PageHeader title="Tambah user" description="User baru langsung dapat masuk dengan email dan kata sandi ini." />
      <UserForm roles={roles.map((role) => ({ code: role.code, name: role.name }))} />
    </div>
  );
}
