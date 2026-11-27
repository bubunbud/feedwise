import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { prisma } from "@/lib/prisma";
import { storageRoot } from "@/lib/storage";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const product = await prisma.product.findFirst({ where: { id, deletedAt: null } });
  if (!product?.imageUrl) return new Response("Tidak ditemukan", { status: 404 });
  return sendStored(_request, product.imageUrl);
}

async function sendStored(request: Request, relativePath: string) {
  const root = path.resolve(storageRoot);
  const target = path.resolve(root, relativePath);
  if (!target.startsWith(root)) return new Response("Tidak ditemukan", { status: 404 });
  try {
    const info = await stat(target);
    const bytes = await readFile(target);
    const type = target.endsWith(".png") ? "image/png" : target.endsWith(".webp") ? "image/webp" : "image/jpeg";
    const etag = `"${Math.round(info.mtimeMs).toString(16)}-${info.size.toString(16)}"`;
    const headers = { "Content-Type": type, ETag: etag, "Cache-Control": "private, max-age=300" };
    if (request.headers.get("if-none-match") === etag) return new Response(null, { status: 304, headers });
    return new Response(bytes, { headers });
  } catch {
    return new Response("Tidak ditemukan", { status: 404 });
  }
}
