import { countryLabel } from "@/lib/countries";

export type PlaceCount = { name: string; jumlah: number };

const missing = "Belum diisi";

export function classifyRespondents(rows: { country: string | null; city: string | null }[]) {
  const countries = new Map<string, PlaceCount>();
  const cities = new Map<string, PlaceCount>();
  for (const row of rows) {
    const country = row.country?.trim().toUpperCase() ?? "";
    add(countries, country, country ? countryLabel(country) : missing);
    const city = row.city?.trim() ?? "";
    add(cities, city.toLocaleLowerCase("id"), city || missing);
  }
  return {
    countries: ranked(countries),
    cities: ranked(cities),
    countryTotal: [...countries.keys()].filter(Boolean).length,
    cityTotal: [...cities.keys()].filter(Boolean).length,
  };
}

function add(groups: Map<string, PlaceCount>, key: string, name: string) {
  const current = groups.get(key);
  if (current) current.jumlah += 1;
  else groups.set(key, { name, jumlah: 1 });
}

function ranked(groups: Map<string, PlaceCount>) {
  return [...groups.entries()]
    .sort(([aKey, a], [bKey, b]) => {
      if (!aKey !== !bKey) return aKey ? -1 : 1;
      return b.jumlah - a.jumlah || a.name.localeCompare(b.name, "id");
    })
    .map(([, item]) => item);
}
