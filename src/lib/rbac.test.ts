import { describe, expect, it } from "vitest";
import { roleCode } from "@/lib/rbac";

describe("roleCode", () => {
  it("menormalkan nama menjadi kode peran", () => {
    expect(roleCode("Marketing Produk")).toBe("marketing_produk");
    expect(roleCode("  Admin-2 ")).toBe("admin_2");
    expect(roleCode("1sales")).toBe("1sales");
  });
});
