"use client";

import { useEffect, useMemo, useState } from "react";
import { Inter } from "next/font/google";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { saveFeedback } from "@/actions/submissions";
import { CountryField } from "@/components/country-field";
import { formCopy, sectionLabel } from "@/lib/form-copy";
import type { FormLang } from "@/lib/form-language";
import { formLanguageEnabled } from "@/lib/form-language";
import {
  emptyAnswer,
  orderedSections,
  questionsInSection,
  validateSubmission,
  type FormQuestion,
  type FormValues,
} from "@/lib/form";

const formFont = Inter({ subsets: ["latin"], weight: ["400", "500", "600", "700"] });

const fieldClass =
  "w-full rounded-lg border border-[#d9e2ef] bg-white px-3 py-2 text-sm text-[#12306c] outline-none placeholder:text-[#8aa0b8] focus:border-[#1e4e9c] focus:ring-2 focus:ring-[#1e4e9c]/15";

export function FeedbackForm({
  product,
  questions,
  initial,
  resumeToken,
  preview = false,
  lang = "id",
  homeHref = "/",
  languageLinks,
}: {
  product: { id: string; code: string; name: string; description: string; descriptionEn?: string | null; imageUrl?: string | null };
  questions: FormQuestion[];
  initial: FormValues;
  resumeToken?: string;
  preview?: boolean;
  lang?: FormLang;
  homeHref?: string;
  languageLinks?: { id: string; en: string };
}) {
  const router = useRouter();
  const copy = formCopy(lang);
  const introduction = lang === "en" && product.descriptionEn?.trim() ? product.descriptionEn : product.description;
  const sections = useMemo(
    () => orderedSections(questions).filter((section) => section !== "Tanda tangan"),
    [questions],
  );
  const [values, setValues] = useState<FormValues>(initial);
  const [errors, setErrors] = useState<string[]>([]);
  const [pending, setPending] = useState(false);
  const [active, setActive] = useState(sections[0] ?? "Data Anda");

  useEffect(() => {
    const onScroll = () => {
      let current = sections[0] ?? "";
      for (const section of sections) {
        const node = document.getElementById(sectionId(section));
        if (node && node.getBoundingClientRect().top <= 140) current = section;
      }
      setActive(current);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [sections]);

  function setIdentity(key: keyof FormValues, value: string) {
    setValues((current) => {
      const next = { ...current, [key]: value };
      if (key === "date" && (!current.signatureDate || current.signatureDate === current.date)) {
        next.signatureDate = value;
      }
      return next;
    });
  }

  function setAnswer(questionId: string, patch: Partial<FormValues["answers"][string]>) {
    setValues((current) => ({
      ...current,
      answers: {
        ...current.answers,
        [questionId]: { ...(current.answers[questionId] ?? emptyAnswer()), ...patch },
      },
    }));
  }

  async function persist(intent: "draft" | "submit") {
    const checked = validateSubmission(questions, values, intent, lang);
    if (!checked.ok) {
      setErrors(checked.errors);
      document.getElementById("form-errors")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    setErrors([]);
    if (preview) return;
    setPending(true);
    const result = await saveFeedback({ productCode: product.code, intent, values, resumeToken, lang });
    setPending(false);
    if (!result.ok) {
      setErrors(result.errors);
      return;
    }
    router.push(result.href);
  }

  return (
    <div className={`${formFont.className} min-h-screen bg-[#f3f6fb] text-[#12306c]`}>
      <header className="bg-[#12306c] text-white">
        <div className="mx-auto max-w-6xl px-4 pb-[77px] pt-6 md:px-6 md:pb-[90px]">
          <div className="mb-3 flex items-center justify-between gap-3">
            {preview ? <span /> : (
              <Link href={homeHref} suppressHydrationWarning className="inline-block text-xs text-white/70 hover:text-white">
                {copy.allProducts}
              </Link>
            )}
            {formLanguageEnabled && languageLinks ? (
              <div className="flex rounded-lg border border-white/25 p-0.5 text-xs font-medium" aria-label={copy.languageLabel}>
                <Link href={languageLinks.id} hrefLang="id" suppressHydrationWarning aria-current={lang === "id" ? "true" : undefined} className={`rounded-md px-2.5 py-1 ${lang === "id" ? "bg-white text-[#12306c]" : "text-white/80 hover:text-white"}`}>
                  IND
                </Link>
                <Link href={languageLinks.en} hrefLang="en" suppressHydrationWarning aria-current={lang === "en" ? "true" : undefined} className={`rounded-md px-2.5 py-1 ${lang === "en" ? "bg-white text-[#12306c]" : "text-white/80 hover:text-white"}`}>
                  ENG
                </Link>
              </div>
            ) : null}
          </div>
          <div className="inline-flex items-center gap-2 rounded-lg bg-white px-2 py-1">
            <img src="/sugih-logo.png" alt="Sugih" className="h-6 w-auto md:h-[29px]" />
            <img src="/feedwise-wordmark.png?v=word" alt="Feedwise" className="h-4 w-auto md:h-[19px]" />
          </div>
          <p className="mt-2 text-xs tracking-wide text-white/75">PT. Sugih Instrumendo Abadi</p>
          <h1 className="mt-4 max-w-3xl text-3xl font-semibold leading-tight tracking-tight text-white">{product.name}</h1>
          <p className="mt-2 text-sm text-white/75">{copy.subtitle}</p>
        </div>
      </header>
      <div className="mx-auto -mt-[45px] grid max-w-6xl gap-6 px-4 pb-8 md:-mt-[58px] md:grid-cols-[240px_1fr] md:px-6">
        <aside className="h-fit max-h-[calc(100vh-2rem)] overflow-y-auto rounded-2xl border border-[#e6eef8] bg-white p-3 shadow-[0_8px_24px_rgba(18,48,108,0.08)] md:sticky md:top-4">
          <p className="border-b border-[#eef3f8] px-2 pb-2 text-xs font-medium text-[#8aa0b8]">{copy.sections}</p>
          <nav className="mt-2 flex gap-2 overflow-x-auto md:block md:space-y-1">
            {sections.map((section, index) => (
              <button
                key={section}
                type="button"
                onClick={() => {
                  setActive(section);
                  document.getElementById(sectionId(section))?.scrollIntoView({ behavior: "smooth", block: "start" });
                }}
                className={`flex min-w-fit items-center gap-2.5 rounded-lg px-2 py-2 text-left text-sm ${
                  active === section ? "bg-[#e7f1fd] font-medium text-[#1e4e9c]" : "text-[#5c6b84] hover:bg-[#f7f9fd]"
                }`}
              >
                <span
                  className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold ${
                    active === section ? "bg-[#1e4e9c] text-white" : "border border-[#d5deea] text-[#8aa0b8]"
                  }`}
                >
                  {index + 1}
                </span>
                {sectionLabel(section, lang)}
              </button>
            ))}
          </nav>
          {product.imageUrl ? (
            <figure className="mt-3 overflow-hidden rounded-xl border border-[#e6eef8] bg-[#f7f9fd]">
              <img
                src={`/api/berkas/produk/${product.id}`}
                alt={product.name}
                className="h-44 w-full object-contain p-3"
              />
              <figcaption className="border-t border-[#eef3f8] bg-white px-3 py-2">
                <span className="block text-xs font-medium text-[#12306c]">{product.code}</span>
                <span className="block text-xs leading-5 text-[#5c6b84]">{product.name}</span>
              </figcaption>
            </figure>
          ) : null}
        </aside>

        <div className="space-y-4">
          <p className="rounded-xl border border-[#efe4b0] bg-[#fff5db] px-4 py-3 text-sm leading-6 text-[#5c4a1a] shadow-sm">{introduction}</p>

          {errors.length ? (
            <div id="form-errors" className="rounded-xl border border-[#f3c7c7] bg-[#fff1f1] px-4 py-3 text-sm text-[#8a2b2b]">
              {errors.map((error) => (
                <p key={error}>{error}</p>
              ))}
            </div>
          ) : (
            <div id="form-errors" />
          )}

          {sections.map((section, index) => {
            const sectionQuestions = questionsInSection(questions, section);
            const showIdentity = section === "Data Anda";
            const showClosing = index === sections.length - 1;
            const rating = sectionQuestions.find((question) => question.type === "rating");
            return (
              <section
                key={section}
                id={sectionId(section)}
                data-section={section}
                className="scroll-mt-6 rounded-2xl border border-[#e6eef8] bg-white p-5 shadow-[0_1px_2px_rgba(18,48,108,0.05)]"
              >
                <div className="mb-4 flex items-center gap-3">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#1e4e9c] text-[11px] font-semibold text-white">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <h2 className="text-lg font-semibold text-[#12306c]">{sectionLabel(section, lang)}</h2>
                </div>

                {showIdentity ? (
                  <div className="mb-5 grid gap-3 sm:grid-cols-2">
                    <Field label={copy.organization} required value={values.organization} onChange={(value) => setIdentity("organization", value)} />
                    <Field label={copy.city} required value={values.city} onChange={(value) => setIdentity("city", value)} />
                    <CountryField
                      label={copy.country}
                      value={values.country}
                      lang={lang}
                      required
                      placeholder={copy.countryPlaceholder}
                      hint={copy.countryHint}
                      emptyLabel={copy.countryEmpty}
                      onChange={(value) => setIdentity("country", value)}
                    />
                    <Field label={copy.contact} value={values.contact} onChange={(value) => setIdentity("contact", value)} />
                    <Field label={copy.position} required value={values.position} onChange={(value) => setIdentity("position", value)} />
                    <Field label={copy.phone} value={values.phone} onChange={(value) => setIdentity("phone", value)} />
                    <Field label={copy.date} type="date" value={values.date} onChange={(value) => setIdentity("date", value)} />
                  </div>
                ) : null}

                {rating ? (
                  <p className="mb-4 rounded-lg bg-[#e1f1ff] px-3 py-2 text-sm text-[#1e4e9c]">
                    {copy.ratingHint(rating.ratingMin, rating.ratingMax)}
                  </p>
                ) : null}

                <div className="space-y-5">
                  {groupFields(sectionQuestions).map((group) =>
                    group.length === 2 && (group[0].type === "text_area" || group[0].type === "text_field") ? (
                      <div key={group[0].questionId} className="grid gap-4 md:grid-cols-2">
                        {group.map((question) => (
                          <QuestionBlock key={question.questionId} question={question} value={values.answers[question.questionId] ?? emptyAnswer()} onChange={(patch) => setAnswer(question.questionId, patch)} copy={copy} preview={preview} />
                        ))}
                      </div>
                    ) : (
                      <QuestionBlock
                        key={group[0].questionId}
                        question={group[0]}
                        value={values.answers[group[0].questionId] ?? emptyAnswer()}
                        onChange={(patch) => setAnswer(group[0].questionId, patch)}
                        copy={copy}
                        preview={preview}
                      />
                    ),
                  )}
                </div>

                {showClosing ? (
                  <div className="mt-6 grid gap-4 border-t border-[#eef3f8] pt-5 md:grid-cols-3">
                    <div>
                      <p className="mb-2 text-center text-xs font-medium text-[#5c6b84]">{copy.nameSign}</p>
                      <SignaturePad
                        name={values.contact.trim()}
                        value={values.signature}
                        placeholder={copy.signerPlaceholder}
                        captured={copy.signatureCaptured}
                        clearLabel={copy.clearSignature}
                        onChange={(signature) => setIdentity("signature", signature)}
                      />
                    </div>
                    <div className="flex flex-col">
                      <p className="mb-2 text-center text-xs font-medium text-[#5c6b84]">{copy.date}</p>
                      <div className="flex min-h-28 flex-1 flex-col justify-end rounded-lg border border-dashed border-[#d9e2ef] bg-white px-3 py-2">
                        <input
                          type="date"
                          value={values.signatureDate}
                          onChange={(event) => setIdentity("signatureDate", event.target.value)}
                          className={`${fieldClass} text-center`}
                        />
                      </div>
                    </div>
                    <div className="flex flex-col">
                      <p className="mb-2 text-center text-xs font-medium text-[#5c6b84]">{copy.stamp}</p>
                      <label className="flex min-h-28 flex-1 cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-[#d9e2ef] bg-white px-3 py-3 text-center text-sm text-[#5c6b84]">
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          className="sr-only"
                          onChange={(event) => {
                            const file = event.target.files?.[0];
                            if (!file) return;
                            const reader = new FileReader();
                            reader.onload = () => setIdentity("stamp", String(reader.result ?? ""));
                            reader.readAsDataURL(file);
                          }}
                        />
                        {values.stamp ? (
                          <img src={values.stamp} alt={copy.stampAlt} className="max-h-24 object-contain" />
                        ) : (
                          copy.chooseStamp
                        )}
                      </label>
                    </div>
                  </div>
                ) : null}
              </section>
            );
          })}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <p className="text-xs text-[#8aa0b8]">{product.code} · PT Sugih Instrumendo Abadi</p>
            {preview ? (
              <p className="text-sm text-[#6b7c93]">{copy.previewNote}</p>
            ) : (
              <div className="flex gap-2">
                <button type="button" disabled={pending} onClick={() => persist("draft")} className="h-11 rounded-lg px-4 text-sm font-medium text-[#5c6b84] hover:bg-white disabled:opacity-50">
                  {copy.saveDraft}
                </button>
                <button type="button" disabled={pending} onClick={() => persist("submit")} className="h-11 rounded-lg bg-[#1e4e9c] px-5 text-sm font-medium text-white hover:bg-[#183f80] disabled:opacity-50">
                  {copy.send}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function sectionId(section: string) {
  return `bagian-${section.toLowerCase().replaceAll(" ", "-")}`;
}

function groupFields(questions: FormQuestion[]) {
  const groups: FormQuestion[][] = [];
  for (let index = 0; index < questions.length; index += 1) {
    const current = questions[index];
    const next = questions[index + 1];
    if (next && (current.type === "text_area" || current.type === "text_field") && next.type === current.type) {
      groups.push([current, next]);
      index += 1;
    } else {
      groups.push([current]);
    }
  }
  return groups;
}

function Field({
  label,
  value,
  onChange,
  type = "text",
  required = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  required?: boolean;
}) {
  return (
    <label className="block space-y-1.5 text-sm">
      <span className="text-xs font-medium text-[#5c6b84]">
        {label}
        {required ? <span className="text-[#1e4e9c]"> *</span> : null}
      </span>
      <input type={type} value={value} onChange={(event) => onChange(event.target.value)} className={fieldClass} />
    </label>
  );
}

function QuestionBlock({
  question,
  value,
  onChange,
  copy,
  preview,
}: {
  question: FormQuestion;
  value: FormValues["answers"][string];
  onChange: (patch: Partial<FormValues["answers"][string]>) => void;
  copy: ReturnType<typeof formCopy>;
  preview: boolean;
}) {
  if (question.type === "rating") {
    return (
      <div className="grid gap-3 border-t border-[#eef3f8] pt-4 md:grid-cols-[minmax(0,1fr)_auto] md:items-start">
        <div>
          <p className="text-sm font-medium text-[#12306c]">
            {question.text}
            {question.required ? <span className="text-[#1e4e9c]"> *</span> : null}
            {preview && question.fallback ? <span className="ml-2 text-[10px] font-medium text-[#8aa0b8]">ID</span> : null}
          </p>
          {question.description ? <p className="mt-0.5 text-xs text-[#6b7c93]">{question.description}</p> : null}
          {question.note ? <p className="mt-1 rounded-lg bg-[#fff5db] px-2 py-1 text-xs leading-5 text-[#5c4a1a]">{question.note}</p> : null}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {Array.from({ length: question.ratingMax - question.ratingMin + 1 }, (_, index) => question.ratingMin + index).map((number) => {
            const selected = value.number === String(number) && !value.na;
            return (
              <button
                key={number}
                type="button"
                onClick={() => onChange({ number: String(number), na: false })}
                className={`h-9 w-9 rounded-lg border text-sm font-medium ${selected ? "border-[#1e4e9c] bg-[#1e4e9c] text-white" : "border-[#d9e2ef] bg-white text-[#12306c] hover:border-[#1e4e9c]"}`}
              >
                {number}
              </button>
            );
          })}
          {question.ratingHasNa ? (
            <button
              type="button"
              onClick={() => onChange({ na: !value.na, number: "" })}
              className={`h-9 rounded-lg border px-2.5 text-xs font-medium ${value.na ? "border-[#12306c] bg-[#12306c] text-white" : "border-[#d9e2ef] bg-white text-[#6b7c93]"}`}
            >
              N/A
            </button>
          ) : null}
          {question.ratingHasComment ? (
            <input
              value={value.comment}
              placeholder={copy.comment}
              onChange={(event) => onChange({ comment: event.target.value })}
              className="h-9 w-40 rounded-lg border border-[#d9e2ef] bg-white px-2 text-xs text-[#12306c] outline-none placeholder:text-[#8aa0b8] focus:border-[#1e4e9c]"
            />
          ) : null}
        </div>
      </div>
    );
  }

  if (question.type === "checkbox") {
    return (
      <label className="flex items-start gap-2 rounded-xl border border-[#d9e2ef] bg-white px-3 py-2.5 text-sm text-[#12306c]">
        <input type="checkbox" className="mt-0.5 accent-[#1e4e9c]" checked={value.bool} onChange={(event) => onChange({ bool: event.target.checked })} />
        <span>
          {question.text}
          {question.required ? <span className="text-[#1e4e9c]"> *</span> : null}
          {preview && question.fallback ? <span className="ml-2 text-[10px] font-medium text-[#8aa0b8]">ID</span> : null}
        </span>
      </label>
    );
  }

  const longChoice = question.options.some((option) => option.optionText.length > 42);

  return (
    <div className="space-y-2">
      <div>
        <p className="text-sm font-medium text-[#12306c]">
          {question.text}
          {question.required ? <span className="text-[#1e4e9c]"> *</span> : null}
          {preview && question.fallback ? <span className="ml-2 text-[10px] font-medium text-[#8aa0b8]">ID</span> : null}
        </p>
        {question.description ? <p className="mt-0.5 text-xs text-[#6b7c93]">{question.description}</p> : null}
        {question.note ? <p className="mt-1 text-xs leading-5 text-[#6b7c93]">{question.note}</p> : null}
        {question.choiceMaxSelect ? <p className="mt-0.5 text-xs text-[#8aa0b8]">{copy.maxChoices(question.choiceMaxSelect)}</p> : null}
      </div>

      {question.type === "multiple_choice" || (question.type === "single_choice" && !longChoice) ? (
        <div className="flex flex-wrap gap-2">
          {question.options.map((option) => {
            const selected = question.type === "single_choice" ? value.text === option.optionValue : value.choices.includes(option.optionValue);
            return (
              <button
                key={option.id}
                type="button"
                onClick={() => {
                  if (question.type === "single_choice") {
                    onChange({ text: option.optionValue });
                    return;
                  }
                  if (selected) {
                    onChange({ choices: value.choices.filter((item) => item !== option.optionValue) });
                    return;
                  }
                  if (question.choiceMaxSelect && value.choices.length >= question.choiceMaxSelect) return;
                  onChange({ choices: [...value.choices, option.optionValue] });
                }}
                className={`rounded-full border px-3 py-1.5 text-sm ${selected ? "border-[#1e4e9c] bg-[#1e4e9c] text-white" : "border-[#d9e2ef] bg-white text-[#12306c] hover:border-[#1e4e9c]"}`}
              >
                {option.optionText}
              </button>
            );
          })}
        </div>
      ) : null}

      {question.type === "single_choice" && longChoice ? (
        <div className="space-y-2">
          {question.options.map((option) => {
            const selected = value.text === option.optionValue;
            return (
              <button
                key={option.id}
                type="button"
                onClick={() => onChange({ text: option.optionValue })}
                className={`block w-full rounded-xl border px-3 py-2.5 text-left text-sm ${selected ? "border-[#1e4e9c] bg-[#e7f1fd] text-[#12306c]" : "border-[#d9e2ef] bg-white text-[#12306c] hover:border-[#1e4e9c]"}`}
              >
                {option.optionText}
              </button>
            );
          })}
        </div>
      ) : null}

      {question.options.some((option) => option.hasTextInput && (option.optionValue === value.text || value.choices.includes(option.optionValue))) ? (
        <input
          value={value.other}
          placeholder={copy.writeIn}
          onChange={(event) => onChange({ other: event.target.value })}
          className={fieldClass}
        />
      ) : null}

      {question.type === "text_field" ? (
        <input
          value={value.text}
          onChange={(event) => onChange({ text: event.target.value })}
          className={fieldClass}
        />
      ) : null}
      {question.type === "text_area" ? (
        <textarea
          value={value.text}
          onChange={(event) => onChange({ text: event.target.value })}
          className={`${fieldClass} min-h-28`}
        />
      ) : null}
      {question.type === "date" ? (
        <input type="date" value={value.date} onChange={(event) => onChange({ date: event.target.value })} className={fieldClass} />
      ) : null}
    </div>
  );
}

function SignaturePad({
  name,
  value,
  placeholder,
  captured,
  clearLabel,
  onChange,
}: {
  name: string;
  value: string;
  placeholder: string;
  captured: string;
  clearLabel: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="space-y-2">
      <div className="overflow-hidden rounded-lg border border-dashed border-[#d9e2ef] bg-white">
        <canvas
          width={520}
          height={140}
          className="h-28 w-full bg-white"
          onPointerDown={(event) => {
            const canvas = event.currentTarget;
            const context = canvas.getContext("2d");
            if (!context) return;
            const rect = canvas.getBoundingClientRect();
            const scaleX = canvas.width / rect.width;
            const scaleY = canvas.height / rect.height;
            let drawing = true;
            context.strokeStyle = "#12306c";
            context.lineWidth = 2;
            context.beginPath();
            context.moveTo((event.clientX - rect.left) * scaleX, (event.clientY - rect.top) * scaleY);
            const move = (moveEvent: PointerEvent) => {
              if (!drawing) return;
              context.lineTo((moveEvent.clientX - rect.left) * scaleX, (moveEvent.clientY - rect.top) * scaleY);
              context.stroke();
            };
            const stop = () => {
              drawing = false;
              canvas.removeEventListener("pointermove", move);
              onChange(canvas.toDataURL("image/png"));
            };
            canvas.addEventListener("pointermove", move);
            canvas.addEventListener("pointerup", stop, { once: true });
            canvas.addEventListener("pointerleave", stop, { once: true });
          }}
        />
        <p className={`border-t border-[#eef3f8] px-3 py-2 text-center text-sm ${name ? "text-[#12306c]" : "text-[#8aa0b8]"}`}>
          {name || placeholder}
        </p>
      </div>
      {value ? <p className="text-xs text-[#1e4e9c]">{captured}</p> : null}
      <button
        type="button"
        className="text-xs text-[#6b7c93]"
        onClick={(event) => {
          const canvas = event.currentTarget.parentElement?.querySelector("canvas");
          canvas?.getContext("2d")?.clearRect(0, 0, canvas.width, canvas.height);
          onChange("");
        }}
      >
        {clearLabel}
      </button>
    </div>
  );
}
