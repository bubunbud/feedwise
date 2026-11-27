import { RoleForm } from "@/components/role-form";
import { PageHeader } from "@/components/ui";
import { requirePermission } from "@/lib/session";

export default async function NewRolePage() {
  await requirePermission("users.write");
  return (
    <div>
      <PageHeader title="Tambah role" description="Role baru bisa dipilih saat menambah atau mengubah user." />
      <RoleForm />
    </div>
  );
}
