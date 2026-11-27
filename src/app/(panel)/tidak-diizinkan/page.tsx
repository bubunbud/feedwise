import { PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/session";

export default async function ForbiddenPage() {
  await requireUser();
  return (
    <PageHeader
      title="Akses ditolak"
      description="Peran Anda tidak memiliki izin untuk membuka halaman itu. Pilih menu lain yang tersedia."
    />
  );
}
