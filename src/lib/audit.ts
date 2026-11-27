import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";

export async function writeAudit(
  userId: string | null,
  action: string,
  entityType: string,
  entityId: string,
  changes?: unknown,
) {
  const headerList = await headers();
  await prisma.auditLog.create({
    data: {
      userId,
      action,
      entityType,
      entityId,
      changes: changes === undefined ? undefined : (changes as object),
      ipAddress: headerList.get("x-forwarded-for"),
      userAgent: headerList.get("user-agent"),
    },
  });
}
