import { requirePermission } from "@/lib/session";

export default async function QuestionsLayout({ children }: { children: React.ReactNode }) {
  await requirePermission("menu.questions");
  return children;
}
