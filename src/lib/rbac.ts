export const roles = ["super_admin", "admin", "sales", "viewer"] as const;
export type Role = (typeof roles)[number];

export const roleLabel: Record<Role, string> = {
  super_admin: "Super admin",
  admin: "Admin",
  sales: "Sales",
  viewer: "Pembaca",
};

export const permissionCatalog = [
  { key: "menu.dashboard", label: "Dashboard", group: "Menu" },
  { key: "menu.products", label: "Produk", group: "Menu" },
  { key: "menu.questions", label: "Bank pertanyaan", group: "Menu" },
  { key: "menu.feedback", label: "List Feedback", group: "Menu" },
  { key: "reports.read", label: "Laporan", group: "Menu" },
  { key: "users.read", label: "Setting · User", group: "Menu" },
  { key: "users.write", label: "Role dan kelola user", group: "Menu" },
  { key: "audit.read", label: "Setting · Audit Log", group: "Menu" },
  { key: "products.write", label: "Mengubah produk", group: "Tindakan" },
  { key: "questions.write", label: "Mengubah pertanyaan", group: "Tindakan" },
  { key: "submissions.fill", label: "Mengisi feedback", group: "Tindakan" },
  { key: "submissions.read.all", label: "Melihat semua feedback", group: "Tindakan" },
  { key: "submissions.review", label: "Meninjau feedback", group: "Tindakan" },
] as const;

export type Permission = (typeof permissionCatalog)[number]["key"];

const matrix = {
  "menu.dashboard": ["super_admin", "admin", "sales", "viewer"],
  "menu.products": ["super_admin", "admin", "sales", "viewer"],
  "menu.questions": ["super_admin", "admin", "sales", "viewer"],
  "menu.feedback": ["super_admin", "admin", "sales", "viewer"],
  "products.write": ["super_admin", "admin"],
  "questions.write": ["super_admin", "admin"],
  "submissions.read.all": ["super_admin", "admin", "viewer"],
  "submissions.review": ["super_admin", "admin"],
  "submissions.fill": ["super_admin", "admin", "sales"],
  "reports.read": ["super_admin", "admin", "viewer", "sales"],
  "users.write": ["super_admin"],
  "users.read": ["super_admin", "admin"],
  "audit.read": ["super_admin", "admin"],
} as const satisfies Record<Permission, readonly Role[]>;

export function defaultPermissions(role: Role): Permission[] {
  return (Object.keys(matrix) as Permission[]).filter((key) => (matrix[key] as readonly Role[]).includes(role));
}

export function isPermission(value: string): value is Permission {
  return permissionCatalog.some((item) => item.key === value);
}

export function isRole(value: string): value is Role {
  return (roles as readonly string[]).includes(value);
}

export function roleCode(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_")
    .replace(/[^a-z0-9_]/g, "")
    .slice(0, 32);
}

export function roleName(code: string, name?: string | null) {
  if (name?.trim()) return name.trim();
  return isRole(code) ? roleLabel[code] : code;
}
