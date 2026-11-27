"use client";

import { useState } from "react";
import { deleteProduct } from "@/actions/products";
import { Button } from "@/components/ui";

export function ArchiveProductButton({ id, code, name }: { id: string; code: string; name: string }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="mt-6">
      <Button type="button" variant="danger" onClick={() => setOpen(true)}>
        Arsipkan produk
      </Button>
      {open ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#12306c]/40 px-4" role="presentation">
          <form
            action={deleteProduct.bind(null, id)}
            role="dialog"
            aria-modal="true"
            aria-labelledby="archive-title"
            className="w-full max-w-lg rounded-2xl border border-[#e6eef8] bg-white p-5 shadow-[0_8px_24px_rgba(18,48,108,0.16)]"
          >
            <h2 id="archive-title" className="text-lg font-semibold text-[#12306c]">
              Arsipkan {code}?
            </h2>
            <p className="mt-2 text-sm leading-6 text-[#5c6b84]">{name} tidak akan menerima feedback baru.</p>
            <ul className="mt-3 list-disc space-y-1 pl-5 text-sm leading-6 text-[#12306c]">
              <li>Form publik dan form sales untuk produk ini tidak bisa diisi lagi.</li>
              <li>Produk hilang dari daftar Produk dan dari portal.</li>
              <li>Halaman edit produk ini tidak bisa dibuka lagi.</li>
              <li>Jawaban yang sudah masuk tetap ada di List Feedback.</li>
              <li>Pengarsipan tidak bisa dibatalkan dari panel.</li>
            </ul>
            <div className="mt-5 flex justify-end gap-2">
              <Button type="button" variant="secondary" onClick={() => setOpen(false)}>
                Tidak
              </Button>
              <Button type="submit" variant="danger">
                Ya, arsipkan
              </Button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  );
}
