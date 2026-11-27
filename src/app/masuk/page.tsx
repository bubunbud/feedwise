"use client";

import { useState } from "react";
import Link from "next/link";
import { Inter } from "next/font/google";
import { loginAction } from "@/actions/auth";
import { Button, ErrorList, Field, Input } from "@/components/ui";

const panelFont = Inter({ subsets: ["latin"], weight: ["400", "500", "600", "700"] });

export default function LoginPage() {
  const [error, setError] = useState("");
  return (
    <main className={`${panelFont.className} min-h-screen bg-[#f3f6fb] text-[#12306c]`}>
      <header className="bg-[#12306c] text-white">
        <div className="mx-auto flex max-w-sm flex-col items-center px-4 pb-16 pt-10">
          <img src="/feedwise-logo.png?v=market" alt="Feedwise" className="h-16 w-auto" />
          <p className="mt-2 text-xs tracking-wide text-white/75">PT. Sugih Instrumendo Abadi</p>
          <p className="mt-3 text-sm text-white/75">Masuk untuk melanjutkan</p>
        </div>
      </header>
      <form
        action={async (formData) => {
          const result = await loginAction(formData);
          if (result?.error) setError(result.error);
        }}
        className="mx-auto -mt-8 w-full max-w-sm space-y-4 rounded-2xl border border-[#e6eef8] bg-white p-6 shadow-[0_8px_24px_rgba(18,48,108,0.08)]"
      >
        <ErrorList errors={error ? [error] : []} />
        <Field label="Email">
          <Input name="email" type="email" required autoComplete="username" />
        </Field>
        <Field label="Kata sandi">
          <Input name="password" type="password" required autoComplete="current-password" />
        </Field>
        <Button type="submit" className="w-full">
          Masuk
        </Button>
      </form>
      <p className="mx-auto mt-4 max-w-sm text-center text-sm text-[#5c6b84]">
        <Link href="/" suppressHydrationWarning className="text-[#1e4e9c]">
          Isi feedback tanpa masuk
        </Link>
      </p>
    </main>
  );
}
