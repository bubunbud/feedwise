import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { can } from "@/lib/access";
import type { Permission } from "@/lib/rbac";

export async function currentUser() {
  const session = await auth();
  if (!session?.user?.id) return null;
  return session.user;
}

export async function requireUser() {
  const user = await currentUser();
  if (!user) redirect("/masuk");
  return user;
}

export async function requirePermission(permission: Permission) {
  const user = await requireUser();
  if (!(await can(user.role, permission))) redirect("/tidak-diizinkan");
  return user;
}

export function roleOf(user: { role: string }) {
  return user.role;
}
