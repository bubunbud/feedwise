"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { saveUser } from "@/actions/users";
import { Button, ErrorList, Field, Input, Select } from "@/components/ui";

export function UserForm({
  id,
  user,
  roles,
}: {
  id?: string;
  user?: { name: string; email: string; role: string; isActive: boolean };
  roles: { code: string; name: string }[];
}) {
  const router = useRouter();
  const [error, setError] = useState("");
  return (
    <form
      action={async (formData) => {
        const result = await saveUser(id ?? null, formData);
        if (result?.error) setError(result.error);
        else {
          router.push("/pengguna");
          router.refresh();
        }
      }}
      className="grid gap-3 rounded-2xl border border-[#e6eef8] bg-white p-4 shadow-[0_8px_24px_rgba(18,48,108,0.06)] md:grid-cols-2"
    >
      <div className="md:col-span-2">
        <ErrorList errors={error ? [error] : []} />
      </div>
      <Field label="Nama">
        <Input name="name" defaultValue={user?.name} required />
      </Field>
      <Field label="Email">
        <Input name="email" type="email" defaultValue={user?.email} required />
      </Field>
      <Field label="Peran">
        <Select name="role" defaultValue={user?.role ?? roles[0]?.code ?? "sales"}>
          {roles.map((role) => (
            <option key={role.code} value={role.code}>
              {role.name}
            </option>
          ))}
        </Select>
      </Field>
      <Field label={id ? "Kata sandi baru" : "Kata sandi"} hint={id ? "Kosongkan jika tidak diganti." : "Minimal 8 karakter."}>
        <Input name="password" type="password" required={!id} autoComplete="new-password" />
      </Field>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="isActive" defaultChecked={user?.isActive ?? true} />
        Akun aktif
      </label>
      <div className="md:col-span-2">
        <Button type="submit">{id ? "Simpan" : "Tambah pengguna"}</Button>
      </div>
    </form>
  );
}
