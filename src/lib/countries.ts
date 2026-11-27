import type { FormLang } from "@/lib/form-language";

const excluded = new Set([
  "AC", "AN", "BU", "CP", "CQ", "CS", "DD", "DG", "DY", "EA", "EU", "EZ", "FX", "HV", "IC",
  "NH", "QO", "RH", "SU", "TA", "TP", "UK", "UN", "VD", "XA", "XB", "YD", "YU", "ZR", "ZZ",
]);

function regionCodes() {
  const english = new Intl.DisplayNames(["en"], { type: "region" });
  const codes: string[] = [];
  for (let first = 65; first <= 90; first += 1) {
    for (let second = 65; second <= 90; second += 1) {
      const code = String.fromCharCode(first) + String.fromCharCode(second);
      if (excluded.has(code)) continue;
      const name = english.of(code);
      if (name && name !== code) codes.push(code);
    }
  }
  return codes;
}

const codes = new Set(regionCodes());

const names = {
  id: new Intl.DisplayNames(["id"], { type: "region" }),
  en: new Intl.DisplayNames(["en"], { type: "region" }),
};

export function isCountryCode(code: string) {
  return codes.has(code.trim().toUpperCase());
}

export function countryName(code: string, lang: FormLang) {
  const normalized = code.trim().toUpperCase();
  const name = names[lang].of(normalized);
  return name && name !== normalized ? name : normalized;
}

export function countryLabel(code: string | null | undefined, lang: FormLang = "id") {
  if (!code?.trim()) return "";
  const normalized = code.trim().toUpperCase();
  if (!isCountryCode(normalized)) return normalized;
  return `${countryName(normalized, lang)} (${normalized})`;
}

export function searchCountries(query: string, lang: FormLang) {
  const needle = query.trim().toLowerCase();
  return [...codes]
    .map((code) => ({ code, name: countryName(code, lang) }))
    .filter((country) => {
      if (!needle) return true;
      return (
        country.code.toLowerCase().includes(needle) ||
        country.name.toLowerCase().includes(needle) ||
        countryName(country.code, "en").toLowerCase().includes(needle) ||
        countryName(country.code, "id").toLowerCase().includes(needle)
      );
    })
    .sort((a, b) => {
      const aExact = a.code.toLowerCase() === needle ? 0 : 1;
      const bExact = b.code.toLowerCase() === needle ? 0 : 1;
      if (aExact !== bExact) return aExact - bExact;
      return a.name.localeCompare(b.name, lang === "en" ? "en" : "id");
    });
}
