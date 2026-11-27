"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { deleteUser } from "@/actions/users";
import { Button } from "@/components/ui";

export function DeleteUserButton({ id, name }: { id: string; name: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");

  return (
    <>
      <button type="button" className="rounded-lg px-2 py-1 text-[#8a2b2b] hover:bg-[#fff1f1]" onClick={() => setOpen(true)}>
        Hapus
      </button>
      {open ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#12306c]/40 px-4" role="presentation">
          <form
            action={async () => {
              const result = await deleteUser(id);
              if (result?.error) {
                setError(result.error);
                return;
              }
              setOpen(false);
              router.refresh();
            }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-user-title"
            className="w-full max-w-lg rounded-2xl border border-[#e6eef8] bg-white p-5 shadow-[0_8px_24px_rgba(18,48,108,0.16)]"
          >
            <h2 id="delete-user-title" className="text-lg font-semibold text-[#12306c]">
              Hapus {name}?
            </h2>
            <p className="mt-2 text-sm leading-6 text-[#5c6b84]">
              Akun ini tidak bisa masuk lagi. Jawaban dan jejak audit yang sudah tercatat tetap tersimpan.
            </p>
            {error ? <p className="mt-3 text-sm text-[#8a2b2b]">{error}</p> : null}
            <div className="mt-5 flex justify-end gap-2">
              <Button type="button" variant="secondary" onClick={() => setOpen(false)}>
                Tidak
              </Button>
              <Button type="submit" variant="danger">
                Ya, hapus
              </Button>
            </div>
          </form>
        </div>
      ) : null}
    </>
  );
}
