import { PageHeader } from "@/components/ui";
import { formatDateTime } from "@/lib/labels";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/session";

export default async function AuditPage() {
  await requirePermission("audit.read");
  const logs = await prisma.auditLog.findMany({
    include: { user: true },
    orderBy: { createdAt: "desc" },
    take: 200,
  });
  return (
    <div>
      <PageHeader title="Audit Log" description="Perubahan produk, pertanyaan, feedback, user, dan hak akses." />
      <div className="overflow-hidden rounded-2xl border border-[#e6eef8] bg-white shadow-[0_8px_24px_rgba(18,48,108,0.06)]">
        <table className="w-full text-left text-sm">
          <thead className="bg-[#f7f9fd] text-[#8aa0b8]">
            <tr>
              <th className="px-3 py-2 font-medium">Waktu</th>
              <th className="px-3 py-2 font-medium">Pengguna</th>
              <th className="px-3 py-2 font-medium">Aksi</th>
              <th className="px-3 py-2 font-medium">Objek</th>
            </tr>
          </thead>
          <tbody>
            {logs.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-3 py-6 text-[#8aa0b8]">
                  Belum ada jejak.
                </td>
              </tr>
            ) : null}
            {logs.map((log) => (
              <tr key={log.id} className="border-t border-[#eef3f8]">
                <td className="px-3 py-2">{formatDateTime(log.createdAt)}</td>
                <td className="px-3 py-2">{log.user?.name ?? "Sistem"}</td>
                <td className="px-3 py-2">{log.action}</td>
                <td className="px-3 py-2">
                  {log.entityType}
                  <span className="block text-xs text-[#8aa0b8]">{log.entityId}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
