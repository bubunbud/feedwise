import { notFound } from "next/navigation";
import { UserForm } from "@/components/user-form";
import { PageHeader } from "@/components/ui";
import { prisma } from "@/lib/prisma";
import { ensureRolePermissions } from "@/lib/access";
import { requirePermission } from "@/lib/session";

export default async function EditUserPage({ params }: { params: Promise<{ id: string }> }) {
  await requirePermission("users.write");
  await ensureRolePermissions();
  const { id } = await params;
  const user = await prisma.user.findFirst({ where: { id, deletedAt: null } });
  if (!user) notFound();
  const roles = await prisma.accessRole.findMany({ orderBy: { name: "asc" } });
  const options = roles.map((role) => ({ code: role.code, name: role.name }));
  if (!options.some((role) => role.code === user.role)) options.push({ code: user.role, name: user.role });

  return (
    <div>
      <PageHeader title="Ubah user" description={user.email} />
      <UserForm id={user.id} roles={options} user={{ name: user.name, email: user.email, role: user.role, isActive: user.isActive }} />
    </div>
  );
}
