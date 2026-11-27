import { describe, expect, it } from "vitest";
import { classifyRespondents } from "@/lib/respondent-places";

describe("classifyRespondents", () => {
  it("menghitung negara dan kota, lalu menggabungkan penulisan yang sama", () => {
    const result = classifyRespondents([
      { country: "id", city: " Bandung " },
      { country: "ID", city: "bandung" },
      { country: "SG", city: "Singapore" },
      { country: null, city: "" },
    ]);
    expect(result.countryTotal).toBe(2);
    expect(result.cityTotal).toBe(2);
    expect(result.countries).toEqual([
      { name: "Indonesia (ID)", jumlah: 2 },
      { name: "Singapura (SG)", jumlah: 1 },
      { name: "Belum diisi", jumlah: 1 },
    ]);
    expect(result.cities[0]).toEqual({ name: "Bandung", jumlah: 2 });
    expect(result.cities.map((item) => item.name)).toContain("Belum diisi");
  });
});
