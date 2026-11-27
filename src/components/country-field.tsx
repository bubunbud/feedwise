"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { countryLabel, searchCountries } from "@/lib/countries";
import type { FormLang } from "@/lib/form-language";

const fieldClass =
  "w-full rounded-lg border border-[#d9e2ef] bg-white px-3 py-2 text-sm text-[#12306c] outline-none placeholder:text-[#8aa0b8] focus:border-[#1e4e9c] focus:ring-2 focus:ring-[#1e4e9c]/15";

export function CountryField({
  label,
  value,
  onChange,
  lang,
  placeholder,
  emptyLabel,
  hint,
  required = false,
}: {
  label: string;
  value: string;
  onChange: (code: string) => void;
  lang: FormLang;
  placeholder: string;
  emptyLabel: string;
  hint: string;
  required?: boolean;
}) {
  const listId = useId();
  const inputId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const matches = useMemo(() => (open && query.trim() ? searchCountries(query, lang).slice(0, 12) : []), [open, query, lang]);
  const shown = value && !open ? countryLabel(value, lang) : query;

  useEffect(() => {
    function close(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  function choose(code: string) {
    onChange(code);
    setQuery("");
    setOpen(false);
  }

  return (
    <div ref={rootRef} className="relative block space-y-1.5 text-sm">
      <label htmlFor={inputId} className="text-xs font-medium text-[#5c6b84]">
        {label}
        {required ? <span className="text-[#1e4e9c]"> *</span> : null}
      </label>
      <input
        id={inputId}
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        value={shown}
        placeholder={placeholder}
        className={fieldClass}
        onFocus={() => {
          setQuery("");
          setActive(0);
          setOpen(true);
        }}
        onChange={(event) => {
          setQuery(event.target.value);
          setActive(0);
          setOpen(true);
        }}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown") {
            event.preventDefault();
            setOpen(true);
            setActive((index) => Math.min(index + 1, Math.max(matches.length - 1, 0)));
          } else if (event.key === "ArrowUp") {
            event.preventDefault();
            setActive((index) => Math.max(index - 1, 0));
          } else if (event.key === "Enter" && open && matches[active]) {
            event.preventDefault();
            choose(matches[active].code);
          } else if (event.key === "Escape") {
            setOpen(false);
          }
        }}
      />
      {open ? (
        <ul id={listId} role="listbox" className="absolute z-20 mt-1 max-h-56 w-full overflow-auto rounded-lg border border-[#d9e2ef] bg-white py-1 shadow-lg">
          {matches.length === 0 ? (
            <li className="px-3 py-2 text-sm text-[#8aa0b8]">{query.trim() ? emptyLabel : hint}</li>
          ) : (
            matches.map((country, index) => (
              <li key={country.code}>
                <button
                  type="button"
                  role="option"
                  aria-selected={country.code === value || index === active}
                  className={`flex w-full items-center justify-between px-3 py-2 text-left text-sm ${index === active ? "bg-[#e7f1fd] text-[#12306c]" : "text-[#12306c]"}`}
                  onMouseDown={(event) => event.preventDefault()}
                  onMouseEnter={() => setActive(index)}
                  onClick={() => choose(country.code)}
                >
                  <span>{country.name}</span>
                  <span className="text-xs font-medium text-[#8aa0b8]">{country.code}</span>
                </button>
              </li>
            ))
          )}
        </ul>
      ) : null}
    </div>
  );
}
