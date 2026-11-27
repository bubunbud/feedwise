"use client";

import { useState } from "react";
import { saveProduct } from "@/actions/products";
import { formLanguageEnabled } from "@/lib/form-language";
import { Button, ErrorList, Field, Input, Textarea } from "@/components/ui";

export function ProductForm({
  id,
  product,
}: {
  id?: string;
  product?: { code: string; name: string; category: string; description: string; descriptionEn?: string | null; isActive: boolean };
}) {
  const [error, setError] = useState("");

  return (
    <form
      action={async (formData) => {
        const result = await saveProduct(id ?? null, formData);
        if (result?.error) setError(result.error);
      }}
      className="max-w-2xl space-y-4"
    >
      <ErrorList errors={error ? [error] : []} />
      <Field label="Kode">
        <Input name="code" defaultValue={product?.code} required placeholder="ABN-PRO-50" />
      </Field>
      <Field label="Nama">
        <Input name="name" defaultValue={product?.name} required />
      </Field>
      <Field label="Kategori">
        <Input name="category" defaultValue={product?.category} required />
      </Field>
      <Field label="Pengantar form" hint="Tampil di bagian atas form feedback.">
        <Textarea name="description" defaultValue={product?.description} required />
      </Field>
      {formLanguageEnabled ? (
        <Field label="Pengantar form (Inggris)" hint="Kosongkan bila form Inggris masih memakai pengantar Indonesia.">
          <Textarea name="descriptionEn" defaultValue={product?.descriptionEn ?? ""} />
        </Field>
      ) : (
        <input type="hidden" name="descriptionEn" value={product?.descriptionEn ?? ""} />
      )}
      <Field label="Gambar produk" hint="PNG, JPEG, atau WebP, maksimal 1,5 MB.">
        <Input name="image" type="file" accept="image/png,image/jpeg,image/webp" />
      </Field>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="isActive" defaultChecked={product?.isActive ?? true} />
        Produk aktif dan bisa diisi
      </label>
      <Button type="submit">{id ? "Simpan produk" : "Buat produk"}</Button>
    </form>
  );
}
