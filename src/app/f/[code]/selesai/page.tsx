import Link from "next/link";
import { formCopy } from "@/lib/form-copy";
import { formLang } from "@/lib/form-language";

export default async function DonePage({
  params,
  searchParams,
}: {
  params: Promise<{ code: string }>;
  searchParams: Promise<{ kode?: string; lang?: string }>;
}) {
  const { code } = await params;
  const { kode, lang: requested } = await searchParams;
  const lang = formLang(requested);
  const text = formCopy(lang);
  const number = kode ?? (lang === "en" ? "recorded" : "sudah tercatat");
  return (
    <main lang={lang} className="mx-auto flex min-h-screen max-w-lg flex-col justify-center px-4">
      <h1 className="text-2xl font-semibold">{text.sentTitle}</h1>
      <p className="mt-2 text-sm text-slate-600">{text.sentBody(number, code)}</p>
      <Link href={lang === "en" ? `/f/${code}?lang=en` : `/f/${code}`} className="mt-6 text-sm text-[#1e4e9c]">
        {text.sentAgain}
      </Link>
      <Link href={lang === "en" ? "/?lang=en" : "/"} className="mt-2 text-sm text-[#1e4e9c]">
        {text.sentOthers}
      </Link>
    </main>
  );
}
