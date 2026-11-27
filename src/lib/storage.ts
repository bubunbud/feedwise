import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

export const storageRoot = path.join(process.cwd(), "storage");

export async function saveDataUrl(dataUrl: string, folder: string, baseName: string) {
  const match = /^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  if (!match) throw new Error("Berkas gambar tidak valid.");
  const buffer = Buffer.from(match[2], "base64");
  if (buffer.length > 1_500_000) throw new Error("Berkas gambar maksimal 1,5 MB.");
  const mime = match[1];
  const ext = mime === "image/png" ? "png" : mime === "image/webp" ? "webp" : "jpg";
  const dir = path.join(storageRoot, folder);
  await mkdir(dir, { recursive: true });
  const fileName = `${baseName}.${ext}`;
  await writeFile(path.join(dir, fileName), buffer);
  return {
    relativePath: `${folder}/${fileName}`,
    size: buffer.length,
    mime,
    fileName,
  };
}

export async function saveUpload(file: File, folder: string, baseName: string) {
  if (!file.size) return null;
  if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
    throw new Error("Gambar harus PNG, JPEG, atau WebP.");
  }
  if (file.size > 1_500_000) throw new Error("Berkas gambar maksimal 1,5 MB.");
  const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
  const dir = path.join(storageRoot, folder);
  await mkdir(dir, { recursive: true });
  const fileName = `${baseName}.${ext}`;
  const buffer = Buffer.from(await file.arrayBuffer());
  await writeFile(path.join(dir, fileName), buffer);
  return { relativePath: `${folder}/${fileName}`, size: buffer.length, mime: file.type, fileName };
}
