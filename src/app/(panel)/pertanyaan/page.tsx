import Link from "next/link";
import { Badge, LinkButton, PageHeader } from "@/components/ui";
import { questionTypeLabel } from "@/lib/labels";
import { loadActiveQuestions } from "@/lib/queries";
import { can } from "@/lib/access";
import { requireUser } from "@/lib/session";
import type { QuestionType } from "@/lib/form";

export default async function QuestionsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; tipe?: string; bagian?: string }>;
}) {
  const user = await requireUser();
  const filters = await searchParams;
  const questions = await loadActiveQuestions();
  const sections = [...new Set(questions.map((question) => question.section))];
  const visible = questions.filter((question) => {
    const haystack = `${question.code} ${question.questionText}`.toLowerCase();
    const matchesQuery = !filters.q || haystack.includes(filters.q.toLowerCase());
    const matchesType = !filters.tipe || question.type === filters.tipe;
    const matchesSection = !filters.bagian || question.section === filters.bagian;
    return matchesQuery && matchesType && matchesSection;
  });

  return (
    <div>
      <PageHeader
        title="Bank pertanyaan"
        description="Pertanyaan di sini bisa di-assign ke lebih dari satu produk."
        action={(await can(user.role, "questions.write")) ? <LinkButton href="/pertanyaan/baru" variant="primary">Pertanyaan baru</LinkButton> : null}
      />
      <form className="mb-4 grid gap-2 md:grid-cols-3">
        <input name="q" defaultValue={filters.q} placeholder="Cari" className="rounded-lg border border-[#d9e2ef] bg-white px-3 py-2 text-sm text-[#12306c] outline-none focus:border-[#1e4e9c]" />
        <select name="bagian" defaultValue={filters.bagian ?? ""} className="rounded-lg border border-[#d9e2ef] bg-white px-3 py-2 text-sm text-[#12306c] outline-none focus:border-[#1e4e9c]">
          <option value="">Semua bagian</option>
          {sections.map((section) => (
            <option key={section}>{section}</option>
          ))}
        </select>
        <select name="tipe" defaultValue={filters.tipe ?? ""} className="rounded-lg border border-[#d9e2ef] bg-white px-3 py-2 text-sm text-[#12306c] outline-none focus:border-[#1e4e9c]">
          <option value="">Semua tipe</option>
          {Object.entries(questionTypeLabel).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        <button className="h-10 rounded-lg border border-[#d9e2ef] bg-white text-sm font-medium text-[#12306c] hover:bg-[#f7f9fd] md:col-span-3 md:w-32">Terapkan</button>
      </form>
      <div className="space-y-2">
        {visible.length === 0 ? <p className="text-sm text-[#8aa0b8]">Tidak ada pertanyaan yang cocok.</p> : null}
        {visible.map((question) => (
          <Link key={question.id} href={`/pertanyaan/${question.id}`} className="block rounded-2xl border border-[#e6eef8] bg-white p-4 shadow-[0_8px_24px_rgba(18,48,108,0.06)] hover:bg-[#f7f9fd]">
            <div className="flex items-center gap-2">
              <span className="font-medium">{question.code}</span>
              <Badge>{questionTypeLabel[question.type as QuestionType]}</Badge>
            </div>
            <p className="mt-1 text-sm">{question.questionText}</p>
            <p className="mt-1 text-xs text-[#8aa0b8]">
              {question.section} · dipakai {question.assignments.length} produk
            </p>
          </Link>
        ))}
      </div>
    </div>
  );
}
