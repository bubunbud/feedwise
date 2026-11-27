import { Shell } from "@/components/shell";
import { permissionsFor } from "@/lib/access";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const permissions = await permissionsFor(user.role);
  const accessRole = await prisma.accessRole.findUnique({ where: { code: user.role } });
  return (
    <Shell user={{ ...user, roleName: accessRole?.name }} permissions={permissions}>
      {children}
    </Shell>
  );
}
