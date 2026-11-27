"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Inter } from "next/font/google";
import { logoutAction } from "@/actions/auth";
import { roleName, type Permission } from "@/lib/rbac";

const panelFont = Inter({ subsets: ["latin"], weight: ["400", "500", "600", "700"] });

const mainLinks: { href: string; label: string; permission: Permission }[] = [
  { href: "/dasbor", label: "Dashboard", permission: "menu.dashboard" },
  { href: "/produk", label: "Produk", permission: "menu.products" },
  { href: "/pertanyaan", label: "Bank pertanyaan", permission: "menu.questions" },
  { href: "/jawaban", label: "List Feedback", permission: "menu.feedback" },
  { href: "/laporan", label: "Laporan", permission: "reports.read" },
];

const settingLinks: { href: string; label: string; permission: Permission }[] = [
  { href: "/pengguna", label: "User", permission: "users.read" },
  { href: "/pengaturan/peran", label: "Role", permission: "users.write" },
  { href: "/audit", label: "Audit Log", permission: "audit.read" },
];

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function itemClass(active: boolean) {
  return `block min-w-fit rounded-lg px-3 py-2 text-sm ${
    active ? "bg-[#e7f1fd] font-medium text-[#1e4e9c]" : "text-[#5c6b84] hover:bg-[#f7f9fd]"
  }`;
}

export function Shell({
  user,
  permissions,
  children,
}: {
  user: { name?: string | null; role: string; roleName?: string | null };
  permissions: Permission[];
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  if (pathname.startsWith("/isi/") || pathname.includes("/pratinjau")) return children;

  const allowed = new Set(permissions);
  const visibleMain = mainLinks.filter((link) => allowed.has(link.permission));
  const visibleSettings = settingLinks.filter((link) => allowed.has(link.permission));

  return (
    <div className={`${panelFont.className} min-h-screen bg-[#f3f6fb] text-[#12306c]`}>
      <header className="bg-[#12306c] text-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 md:px-6">
          <div>
            <div className="inline-flex items-center gap-2 rounded-lg bg-white px-2 py-1">
              <img src="/sugih-logo.png" alt="Sugih" className="h-6 w-auto md:h-[29px]" />
              <img src="/feedwise-wordmark.png?v=word" alt="Feedwise" className="h-4 w-auto md:h-[19px]" />
            </div>
            <p className="mt-1 text-[0.8625rem] tracking-wide text-white/75">PT. Sugih Instrumendo Abadi</p>
          </div>
          <div className="flex items-center gap-3">
            <p className="hidden text-right text-sm text-white/75 sm:block">
              {user.name}
              <span className="block text-xs text-white/60">{roleName(user.role, user.roleName)}</span>
            </p>
            <form action={logoutAction}>
              <button className="rounded-lg border border-white/25 px-3 py-1.5 text-sm text-white hover:bg-white/10">Keluar</button>
            </form>
          </div>
        </div>
      </header>
      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-6 md:grid-cols-[240px_1fr] md:px-6">
        <aside className="h-fit rounded-2xl border border-[#e6eef8] bg-white p-3 shadow-[0_8px_24px_rgba(18,48,108,0.08)] md:sticky md:top-6">
          <p className="border-b border-[#eef3f8] px-2 pb-2 text-xs font-medium text-[#8aa0b8]">Menu</p>
          <nav className="mt-2 flex gap-1 overflow-x-auto md:block md:space-y-1">
            {visibleMain.map((link) => (
              <Link key={link.href} href={link.href} suppressHydrationWarning className={itemClass(isActive(pathname, link.href))}>
                {link.label}
              </Link>
            ))}
            {visibleSettings.length > 0 ? (
              <div className="contents md:mt-3 md:block md:border-t md:border-[#eef3f8] md:pt-2">
                <p className="hidden px-3 py-1 text-xs font-medium text-[#8aa0b8] md:block">Setting</p>
                {visibleSettings.map((link) => (
                  <Link key={link.href} href={link.href} suppressHydrationWarning className={`${itemClass(isActive(pathname, link.href))} md:pl-6`}>
                    {link.label}
                  </Link>
                ))}
              </div>
            ) : null}
          </nav>
        </aside>
        <main className="min-w-0">{children}</main>
      </div>
    </div>
  );
}
