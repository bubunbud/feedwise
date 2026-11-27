"use client";

import { useMemo, useState } from "react";
import { DndContext, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, arrayMove, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { saveAssignments } from "@/actions/products";
import { formLanguageEnabled } from "@/lib/form-language";
import { questionTypeLabel } from "@/lib/labels";
import type { QuestionType } from "@/lib/form";
import { Button, ErrorList, Input, Textarea } from "@/components/ui";

export type AssignmentRow = {
  questionId: string;
  code: string;
  type: QuestionType;
  defaultText: string;
  defaultSection: string;
  isRequired: boolean;
  sectionOverride: string;
  questionTextOverride: string;
  questionTextOverrideEn: string;
  noteOverride: string;
  noteOverrideEn: string;
  deleted?: boolean;
};

export type BankItem = {
  id: string;
  code: string;
  section: string;
  questionText: string;
  type: QuestionType;
  isRequired: boolean;
};

export function AssignmentBoard({ productId, initial, bank }: { productId: string; initial: AssignmentRow[]; bank: BankItem[] }) {
  const [rows, setRows] = useState(initial);
  const [query, setQuery] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));
  const available = useMemo(() => {
    const used = new Set(rows.map((row) => row.questionId));
    return bank.filter((item) => !used.has(item.id) && `${item.code} ${item.questionText} ${item.section}`.toLowerCase().includes(query.toLowerCase()));
  }, [bank, query, rows]);

  function onDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    setRows((current) => {
      const oldIndex = current.findIndex((row) => row.questionId === active.id);
      const newIndex = current.findIndex((row) => row.questionId === over.id);
      return arrayMove(current, oldIndex, newIndex);
    });
  }

  async function save() {
    setError("");
    setMessage("");
    const result = await saveAssignments(
      productId,
      rows.map((row) => ({
        questionId: row.questionId,
        isRequired: row.isRequired,
        sectionOverride: row.sectionOverride,
        questionTextOverride: row.questionTextOverride,
        questionTextOverrideEn: row.questionTextOverrideEn,
        noteOverride: row.noteOverride,
        noteOverrideEn: row.noteOverrideEn,
      })),
    );
    if (result && "error" in result && result.error) {
      setError(result.error);
      return;
    }
    const removed = (result && "removed" in result ? result.removed : []) ?? [];
    if (removed.length) {
      setRows((current) => current.filter((row) => !row.deleted));
      setMessage(`Assignment tersimpan. Pertanyaan yang sudah dihapus dari bank dilepas: ${removed.join(", ")}.`);
      return;
    }
    setMessage("Assignment tersimpan.");
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <div className="space-y-3">
        <ErrorList errors={error ? [error] : []} />
        {message ? <p className="text-sm text-emerald-700">{message}</p> : null}
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
          <SortableContext items={rows.map((row) => row.questionId)} strategy={verticalListSortingStrategy}>
            <div className="space-y-2">
              {rows.map((row, index) => (
                <SortableRow
                  key={row.questionId}
                  row={row}
                  index={index}
                  onChange={(next) => setRows(rows.map((item) => (item.questionId === row.questionId ? next : item)))}
                  onRemove={() => setRows(rows.filter((item) => item.questionId !== row.questionId))}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
        {rows.length === 0 ? <p className="text-sm text-[#8aa0b8]">Belum ada pertanyaan. Tambahkan dari bank di samping.</p> : null}
        <Button type="button" onClick={save}>
          Simpan assignment
        </Button>
      </div>
      <aside className="space-y-3 rounded-2xl border border-[#e6eef8] bg-white p-3 shadow-[0_8px_24px_rgba(18,48,108,0.06)]">
        <p className="text-sm font-medium">Bank pertanyaan</p>
        <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Cari pertanyaan" />
        <div className="max-h-[32rem] space-y-2 overflow-auto">
          {available.map((item) => (
            <button
              key={item.id}
              type="button"
              className="block w-full rounded-xl border border-[#e6eef8] px-3 py-2 text-left text-sm hover:bg-[#f7f9fd]"
              onClick={() =>
                setRows([
                  ...rows,
                  {
                    questionId: item.id,
                    code: item.code,
                    type: item.type,
                    defaultText: item.questionText,
                    defaultSection: item.section,
                    isRequired: item.isRequired,
                    sectionOverride: "",
                    questionTextOverride: "",
                    questionTextOverrideEn: "",
                    noteOverride: "",
                    noteOverrideEn: "",
                  },
                ])
              }
            >
              <span className="font-medium">{item.code}</span>
              <span className="mt-1 block text-[#5c6b84]">{item.questionText}</span>
            </button>
          ))}
        </div>
      </aside>
    </div>
  );
}

function SortableRow({
  row,
  index,
  onChange,
  onRemove,
}: {
  row: AssignmentRow;
  index: number;
  onChange: (row: AssignmentRow) => void;
  onRemove: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: row.questionId });
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className="rounded-2xl border border-[#e6eef8] bg-white p-3 shadow-[0_8px_24px_rgba(18,48,108,0.04)]"
    >
      <div className="flex items-start gap-3">
        <button type="button" className="cursor-grab px-1 text-[#8aa0b8]" {...attributes} {...listeners} aria-label="Seret untuk mengurutkan">
          ::
        </button>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium">
            {index + 1}. {row.code} · {questionTypeLabel[row.type]}
          </p>
          <p className="text-sm text-[#5c6b84]">{row.defaultText}</p>
          <p className="text-xs text-[#8aa0b8]">Bagian bawaan: {row.defaultSection}</p>
          {row.deleted ? (
            <p className="mt-1 text-xs text-[#8a2b2b]">Pertanyaan ini sudah dihapus dari bank. Saat disimpan, baris ini dilepas. Override di baris lain tetap tersimpan.</p>
          ) : null}
        </div>
        <Button type="button" variant="ghost" onClick={onRemove}>
          Lepas
        </Button>
      </div>
      <div className="mt-3 grid gap-2 md:grid-cols-2">
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={row.isRequired} onChange={(event) => onChange({ ...row, isRequired: event.target.checked })} />
          Wajib untuk produk ini
        </label>
        <Input value={row.sectionOverride} placeholder="Override bagian" onChange={(event) => onChange({ ...row, sectionOverride: event.target.value })} />
        <Input
          value={row.questionTextOverride}
          placeholder="Override teks pertanyaan"
          onChange={(event) => onChange({ ...row, questionTextOverride: event.target.value })}
        />
        <Textarea
          value={row.noteOverride}
          placeholder="Override catatan, khusus produk ini"
          onChange={(event) => onChange({ ...row, noteOverride: event.target.value })}
        />
        {formLanguageEnabled ? (
          <>
            <Input
              value={row.questionTextOverrideEn}
              placeholder="Override teks pertanyaan (Inggris)"
              onChange={(event) => onChange({ ...row, questionTextOverrideEn: event.target.value })}
            />
            <Textarea
              value={row.noteOverrideEn}
              placeholder="Override catatan (Inggris)"
              onChange={(event) => onChange({ ...row, noteOverrideEn: event.target.value })}
            />
          </>
        ) : null}
      </div>
    </div>
  );
}
