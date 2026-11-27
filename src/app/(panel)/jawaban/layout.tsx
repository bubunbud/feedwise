import { requirePermission } from "@/lib/session";

export default async function FeedbackLayout({ children }: { children: React.ReactNode }) {
  await requirePermission("menu.feedback");
  return children;
}
