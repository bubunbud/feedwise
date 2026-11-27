"use client";

import { useState } from "react";
import { saveQuestion, type QuestionInput } from "@/actions/questions";
import { questionTypes, type QuestionType } from "@/lib/form";
import { questionTypeLabel } from "@/lib/labels";
import { formLanguageEnabled } from "@/lib/form-language";
import { slugValue } from "@/lib/utils";
import { Button, ErrorList, Field, Input, Select, Textarea } from "@/components/ui";

type OptionDraft = { optionText: string; optionTextEn: string; optionValue: string; hasTextInput: boolean };

const initialOptions: OptionDraft[] = [
  { optionText: "", optionTextEn: "", optionValue: "", hasTextInput: false },
  { optionText: "", optionTextEn: "", optionValue: "", hasTextInput: false },
];

export function QuestionEditor({ initial, id }: { initial?: QuestionInput; id?: string }) {
  const [type, setType] = useState<QuestionType>(initial?.type ?? "text_field");
  const [options, setOptions] = useState<OptionDraft[]>(initial?.options.length ? initial.options : initialOptions);
  const [error, setError] = useState("");
  const choice = type === "single_choice" || type === "multiple_choice";

  async function onSubmit(formData: FormData) {
    setError("");
    const input: QuestionInput = {
      code: String(formData.get("code") ?? ""),
      section: String(formData.get("section") ?? ""),
      questionText: String(formData.get("questionText") ?? ""),
      questionTextEn: String(formData.get("questionTextEn") ?? ""),
      description: String(formData.get("description") ?? ""),
      descriptionEn: String(formData.get("descriptionEn") ?? ""),
      note: String(formData.get("note") ?? ""),
      noteEn: String(formData.get("noteEn") ?? ""),
      type,
      isRequired: formData.get("isRequired") === "on",
      orderHint: Number(formData.get("orderHint") ?? 0),
      ratingMin: type === "rating" ? Number(formData.get("ratingMin") ?? 1) : null,
      ratingMax: type === "rating" ? Number(formData.get("ratingMax") ?? 5) : null,
      ratingHasNa: type === "rating" && formData.get("ratingHasNa") === "on",
      ratingHasComment: type === "rating" && formData.get("ratingHasComment") === "on",
      choiceMaxSelect: type === "multiple_choice" && formData.get("choiceMaxSelect") ? Number(formData.get("choiceMaxSelect")) : null,
      emptyFallback: String(formData.get("emptyFallback") ?? ""),
      options: choice
        ? options
            .filter((option) => option.optionText.trim())
            .map((option) => ({
              ...option,
              optionValue: option.optionValue.trim() || slugValue(option.optionText),
            }))
        : [],
    };
    const result = await saveQuestion(input, id);
    if (result?.error) setError(result.error);
  }

  return (
    <form action={onSubmit} className="space-y-4">
      <ErrorList errors={error ? [error] : []} />
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Kode">
          <Input name="code" defaultValue={initial?.code} required placeholder="Q-ACCURACY" />
        </Field>
        <Field label="Bagian">
          <Input name="section" defaultValue={initial?.section} required placeholder="Kesan Anda" />
        </Field>
      </div>
      <Field label="Pertanyaan">
        <Textarea name="questionText" defaultValue={initial?.questionText} required />
      </Field>
      {formLanguageEnabled ? (
        <Field label="Pertanyaan (Inggris)" hint="Kosongkan bila belum ada. Form Inggris memakai teks Indonesia.">
          <Textarea name="questionTextEn" defaultValue={initial?.questionTextEn} />
        </Field>
      ) : (
        <input type="hidden" name="questionTextEn" value={initial?.questionTextEn ?? ""} />
      )}
      <Field label="Petunjuk" hint="Tampil di bawah pertanyaan.">
        <Input name="description" defaultValue={initial?.description} />
      </Field>
      {formLanguageEnabled ? (
        <Field label="Petunjuk (Inggris)">
          <Input name="descriptionEn" defaultValue={initial?.descriptionEn} />
        </Field>
      ) : (
        <input type="hidden" name="descriptionEn" value={initial?.descriptionEn ?? ""} />
      )}
      <Field label="Catatan" hint="Untuk disclaimer atau penjelasan yang lebih panjang.">
        <Textarea name="note" defaultValue={initial?.note} />
      </Field>
      {formLanguageEnabled ? (
        <Field label="Catatan (Inggris)">
          <Textarea name="noteEn" defaultValue={initial?.noteEn} />
        </Field>
      ) : (
        <input type="hidden" name="noteEn" value={initial?.noteEn ?? ""} />
      )}
      <div className="grid gap-4 md:grid-cols-3">
        <Field label="Tipe">
          <Select value={type} onChange={(event) => setType(event.target.value as QuestionType)}>
            {questionTypes.map((item) => (
              <option key={item} value={item}>
                {questionTypeLabel[item]}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Urutan default">
          <Input name="orderHint" type="number" min={0} defaultValue={initial?.orderHint ?? 0} />
        </Field>
        <label className="mt-7 flex items-center gap-2 text-sm">
          <input type="checkbox" name="isRequired" defaultChecked={initial?.isRequired} />
          Wajib diisi
        </label>
      </div>

      {type === "rating" ? (
        <div className="grid gap-4 md:grid-cols-4">
          <Field label="Minimum">
            <Input name="ratingMin" type="number" defaultValue={initial?.ratingMin ?? 1} />
          </Field>
          <Field label="Maksimum">
            <Input name="ratingMax" type="number" defaultValue={initial?.ratingMax ?? 5} />
          </Field>
          <label className="mt-7 flex items-center gap-2 text-sm">
            <input type="checkbox" name="ratingHasNa" defaultChecked={initial?.ratingHasNa ?? true} />
            Ada N/A
          </label>
          <label className="mt-7 flex items-center gap-2 text-sm">
            <input type="checkbox" name="ratingHasComment" defaultChecked={initial?.ratingHasComment ?? true} />
            Ada catatan
          </label>
        </div>
      ) : null}

      {type === "multiple_choice" ? (
        <Field label="Maksimal pilihan" hint="Kosongkan bila tidak dibatasi.">
          <Input name="choiceMaxSelect" type="number" min={1} defaultValue={initial?.choiceMaxSelect ?? ""} />
        </Field>
      ) : null}

      {type === "single_choice" ? (
        <Field label="Jawaban jika kosong" hint="Contoh izin komentar: tidak dicentang dianggap Tidak.">
          <Input name="emptyFallback" defaultValue={initial?.emptyFallback} />
        </Field>
      ) : null}

      {choice ? (
        <div className="space-y-2">
          <p className="text-sm font-medium">Pilihan jawaban</p>
          {options.map((option, index) => (
            <div key={index} className={`grid gap-2 ${formLanguageEnabled ? "md:grid-cols-[1fr_1fr_160px_auto_auto]" : "md:grid-cols-[1fr_180px_auto_auto]"}`}>
              <Input
                value={option.optionText}
                placeholder="Teks pilihan"
                onChange={(event) => {
                  const next = [...options];
                  next[index] = { ...option, optionText: event.target.value };
                  setOptions(next);
                }}
              />
              {formLanguageEnabled ? (
                <Input
                  value={option.optionTextEn}
                  placeholder="English choice"
                  onChange={(event) => {
                    const next = [...options];
                    next[index] = { ...option, optionTextEn: event.target.value };
                    setOptions(next);
                  }}
                />
              ) : null}
              <Input
                value={option.optionValue}
                placeholder="nilai"
                onChange={(event) => {
                  const next = [...options];
                  next[index] = { ...option, optionValue: event.target.value };
                  setOptions(next);
                }}
              />
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={option.hasTextInput}
                  onChange={(event) => {
                    const next = [...options];
                    next[index] = { ...option, hasTextInput: event.target.checked };
                    setOptions(next);
                  }}
                />
                Isi teks
              </label>
              <Button type="button" variant="ghost" onClick={() => setOptions(options.filter((_, item) => item !== index))}>
                Hapus
              </Button>
            </div>
          ))}
          <Button type="button" variant="secondary" onClick={() => setOptions([...options, { optionText: "", optionTextEn: "", optionValue: "", hasTextInput: false }])}>
            Tambah pilihan
          </Button>
        </div>
      ) : null}

      <Button type="submit">{id ? "Simpan perubahan" : "Buat pertanyaan"}</Button>
    </form>
  );
}
