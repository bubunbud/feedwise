import Link from "next/link";
import { DeleteRoleButton } from "@/components/delete-role-button";
import { Badge, LinkButton, PageHeader } from "@/components/ui";
import { prisma } from "@/lib/prisma";
import { ensureRolePermissions } from "@/lib/access";
import { isRole, permissionCatalog } from "@/lib/rbac";
import { requirePermission } from "@/lib/session";

const builtinOrder = ["super_admin", "admin", "sales", "viewer"];

export default async function RolesPage() {
  await requirePermission("users.write");
  await ensureRolePermissions();
  const roles = await prisma.accessRole.findMany({ orderBy: { name: "asc" } });
  const counts = await prisma.rolePermission.groupBy({ by: ["role"], _count: { permission: true } });
  const countFor = new Map(counts.map((item) => [item.role, item._count.permission]));
  const ordered = [...roles].sort((a, b) => {
    const left = builtinOrder.indexOf(a.code);
    const right = builtinOrder.indexOf(b.code);
    if (left === -1 && right === -1) return a.name.localeCompare(b.name, "id");
    if (left === -1) return 1;
    if (right === -1) return -1;
    return left - right;
  });

  return (
    <div>
      <PageHeader
        title="Role"
        description="Setiap role menyimpan hak menu dan tindakannya. User memakai role yang dipilih di menu User."
        action={<LinkButton href="/pengaturan/peran/baru" variant="primary">Tambah role</LinkButton>}
      />
      <div className="overflow-hidden rounded-2xl border border-[#e6eef8] bg-white shadow-[0_8px_24px_rgba(18,48,108,0.06)]">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="bg-[#f7f9fd] text-[#8aa0b8]">
              <tr>
                <th className="px-3 py-2 font-medium">Nama</th>
                <th className="px-3 py-2 font-medium">Kode</th>
                <th className="px-3 py-2 font-medium">Hak akses</th>
                <th className="px-3 py-2 font-medium">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {ordered.map((role) => {
                const builtin = isRole(role.code);
                const count = role.locked ? permissionCatalog.length : (countFor.get(role.code) ?? 0);
                return (
                  <tr key={role.code} className="border-t border-[#eef3f8]">
                    <td className="px-3 py-3 font-medium text-[#12306c]">
                      <span className="mr-2">{role.name}</span>
                      {builtin ? <Badge>Bawaan</Badge> : null}
                    </td>
                    <td className="px-3 py-3">{role.code}</td>
                    <td className="px-3 py-3">{role.locked ? "Semua" : `${count} hak`}</td>
                    <td className="px-3 py-3">
                      {role.locked ? (
                        <span className="text-xs text-[#8aa0b8]">Selalu memiliki semua akses</span>
                      ) : (
                        <div className="flex items-center gap-1">
                          <Link className="rounded-lg px-2 py-1 text-[#1e4e9c] hover:bg-[#f7f9fd]" href={`/pengaturan/peran/${role.code}`}>
                            Ubah
                          </Link>
                          {builtin ? null : <DeleteRoleButton code={role.code} name={role.name} />}
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
