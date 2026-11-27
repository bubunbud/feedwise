"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createRole, saveRoleAccess } from "@/actions/roles";
import { Button, ErrorList, Field, Input } from "@/components/ui";
import { permissionCatalog, type Permission } from "@/lib/rbac";

export function RoleForm({
  role,
  name,
  granted,
}: {
  role?: string;
  name?: string;
  granted?: Permission[];
}) {
  const router = useRouter();
  const [error, setError] = useState("");
  const groups = ["Menu", "Tindakan"] as const;

  return (
    <form
      action={async (formData) => {
        const result = role ? await saveRoleAccess(role, formData) : await createRole(formData);
        if (result?.error) setError(result.error);
        else {
          router.push("/pengaturan/peran");
          router.refresh();
        }
      }}
      className="rounded-2xl border border-[#e6eef8] bg-white p-4 shadow-[0_8px_24px_rgba(18,48,108,0.06)]"
    >
      <ErrorList errors={error ? [error] : []} />
      <div className="grid gap-3 md:grid-cols-2">
        <Field label="Nama">
          <Input name="name" defaultValue={name} required />
        </Field>
        <Field label="Kode" hint={role ? "Kode tidak bisa diubah karena dipakai user." : "Huruf kecil, angka, atau garis bawah. Contoh: marketing."}>
          <Input name="code" defaultValue={role} required disabled={Boolean(role)} />
        </Field>
      </div>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        {groups.map((group) => (
          <fieldset key={group} className="space-y-2">
            <legend className="text-xs font-medium text-[#8aa0b8]">{group}</legend>
            {permissionCatalog
              .filter((item) => item.group === group)
              .map((item) => (
                <label key={item.key} className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-[#f7f9fd]">
                  <input type="checkbox" name="permission" value={item.key} defaultChecked={granted?.includes(item.key)} />
                  {item.label}
                </label>
              ))}
          </fieldset>
        ))}
      </div>
      <div className="mt-4">
        <Button type="submit">{role ? "Simpan" : "Tambah role"}</Button>
      </div>
    </form>
  );
}
