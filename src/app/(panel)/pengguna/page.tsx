import Link from "next/link";
import { DeleteUserButton } from "@/components/delete-user-button";
import { Badge, LinkButton, PageHeader } from "@/components/ui";
import { prisma } from "@/lib/prisma";
import { can, ensureRolePermissions } from "@/lib/access";
import { roleName } from "@/lib/rbac";
import { requirePermission } from "@/lib/session";

export default async function UsersPage() {
  const actor = await requirePermission("users.read");
  const writable = await can(actor.role, "users.write");
  await ensureRolePermissions();
  const users = await prisma.user.findMany({ where: { deletedAt: null }, orderBy: { name: "asc" } });
  const roles = await prisma.accessRole.findMany();
  const names = new Map(roles.map((role) => [role.code, role.name]));

  return (
    <div>
      <PageHeader
        title="User"
        description="Setiap user memakai satu peran. Hak menu peran diatur di Setting · Role."
        action={writable ? <LinkButton href="/pengguna/baru" variant="primary">Tambah user</LinkButton> : null}
      />
      <div className="overflow-hidden rounded-2xl border border-[#e6eef8] bg-white shadow-[0_8px_24px_rgba(18,48,108,0.06)]">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="bg-[#f7f9fd] text-[#8aa0b8]">
              <tr>
                <th className="px-3 py-2 font-medium">Nama</th>
                <th className="px-3 py-2 font-medium">Email</th>
                <th className="px-3 py-2 font-medium">Peran</th>
                <th className="px-3 py-2 font-medium">Status</th>
                {writable ? <th className="px-3 py-2 font-medium">Aksi</th> : null}
              </tr>
            </thead>
            <tbody>
              {users.length === 0 ? (
                <tr>
                  <td colSpan={writable ? 5 : 4} className="px-3 py-8 text-[#8aa0b8]">
                    Belum ada user.
                  </td>
                </tr>
              ) : (
                users.map((user) => (
                  <tr key={user.id} className="border-t border-[#eef3f8]">
                    <td className="px-3 py-3 font-medium text-[#12306c]">{user.name}</td>
                    <td className="px-3 py-3">{user.email}</td>
                    <td className="px-3 py-3">{roleName(user.role, names.get(user.role))}</td>
                    <td className="px-3 py-3">
                      <Badge tone={user.isActive ? "good" : "warn"}>{user.isActive ? "Aktif" : "Nonaktif"}</Badge>
                    </td>
                    {writable ? (
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-1">
                          <Link className="rounded-lg px-2 py-1 text-[#1e4e9c] hover:bg-[#f7f9fd]" href={`/pengguna/${user.id}`}>
                            Ubah
                          </Link>
                          {user.id === actor.id ? null : <DeleteUserButton id={user.id} name={user.name} />}
                        </div>
                      </td>
                    ) : null}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
