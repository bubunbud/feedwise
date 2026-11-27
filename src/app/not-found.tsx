import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-screen max-w-lg flex-col justify-center px-4">
      <h1 className="text-2xl font-semibold">Halaman tidak ditemukan</h1>
      <Link href="/" className="mt-4 text-sm text-blue-800">
        Ke daftar produk
      </Link>
    </main>
  );
}
