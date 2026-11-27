"use client";

import { useState } from "react";

export function PrintPdfButton({ href }: { href: string }) {
  const [pending, setPending] = useState(false);

  async function printPdf() {
    setPending(true);
    try {
      const response = await fetch(href);
      if (!response.ok) return;
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const frame = document.createElement("iframe");
      frame.title = "Cetak feedback";
      frame.style.position = "fixed";
      frame.style.right = "0";
      frame.style.bottom = "0";
      frame.style.width = "0";
      frame.style.height = "0";
      frame.style.border = "0";
      frame.src = url;
      frame.onload = () => {
        frame.contentWindow?.focus();
        frame.contentWindow?.print();
        window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
      };
      document.body.appendChild(frame);
    } finally {
      setPending(false);
    }
  }

  return (
    <button
      type="button"
      onClick={printPdf}
      disabled={pending}
      className="inline-flex h-10 items-center rounded-lg border border-[#d9e2ef] bg-white px-3 text-sm font-medium text-[#12306c] hover:bg-[#f7f9fd] disabled:opacity-50"
    >
      Cetak
    </button>
  );
}
