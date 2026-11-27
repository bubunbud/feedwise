import { readFile } from "node:fs/promises";
import path from "node:path";
import { auth } from "@/auth";
import { can } from "@/lib/access";
import { prisma } from "@/lib/prisma";
import { storageRoot } from "@/lib/storage";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) return new Response("Tidak diizinkan", { status: 401 });
  const { id } = await context.params;
  const file = await prisma.feedbackAttachment.findUnique({ include: { submission: true }, where: { id } });
  if (!file) return new Response("Tidak ditemukan", { status: 404 });
  if (!(await can(session.user.role, "submissions.read.all")) && file.submission.submittedByUserId !== session.user.id) {
    return new Response("Tidak diizinkan", { status: 403 });
  }
  const root = path.resolve(storageRoot);
  const target = path.resolve(root, file.filePath);
  if (!target.startsWith(root)) return new Response("Tidak ditemukan", { status: 404 });
  const bytes = await readFile(target);
  return new Response(bytes, { headers: { "Content-Type": file.mimeType } });
}
