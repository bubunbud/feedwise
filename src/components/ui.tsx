import Link from "next/link";
import { cn } from "@/lib/utils";

export function Button({
  variant = "primary",
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "ghost" | "danger" }) {
  return (
    <button
      className={cn(
        "inline-flex h-10 items-center justify-center rounded-lg px-3 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-50",
        variant === "primary" && "bg-[#1e4e9c] text-white hover:bg-[#183f80]",
        variant === "secondary" && "border border-[#d9e2ef] bg-white text-[#12306c] hover:bg-[#f7f9fd]",
        variant === "ghost" && "text-[#5c6b84] hover:bg-[#f7f9fd]",
        variant === "danger" && "border border-[#f3c7c7] bg-white text-[#8a2b2b] hover:bg-[#fff1f1]",
        className,
      )}
      {...props}
    />
  );
}

export function LinkButton({
  href,
  variant = "secondary",
  children,
}: {
  href: string;
  variant?: "primary" | "secondary" | "ghost";
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      suppressHydrationWarning
      className={cn(
        "inline-flex h-10 items-center justify-center rounded-lg px-3 text-sm font-medium",
        variant === "primary" && "bg-[#1e4e9c] text-white hover:bg-[#183f80]",
        variant === "secondary" && "border border-[#d9e2ef] bg-white text-[#12306c] hover:bg-[#f7f9fd]",
        variant === "ghost" && "text-[#5c6b84] hover:bg-[#f7f9fd]",
      )}
    >
      {children}
    </Link>
  );
}

export function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-medium text-[#12306c]">{label}</span>
      {children}
      {hint ? <span className="block text-xs text-[#8aa0b8]">{hint}</span> : null}
    </label>
  );
}

const control =
  "w-full rounded-lg border border-[#d9e2ef] bg-white px-3 py-2 text-sm text-[#12306c] outline-none placeholder:text-[#8aa0b8] focus:border-[#1e4e9c] focus:ring-2 focus:ring-[#1e4e9c]/15";

export function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(control, props.className)} {...props} />;
}

export function Textarea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn(control, "min-h-28", props.className)} {...props} />;
}

export function Select(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={cn(control, props.className)} {...props} />;
}

export function Card({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-2xl border border-[#e6eef8] bg-white shadow-[0_8px_24px_rgba(18,48,108,0.06)]", className)}>
      {children}
    </section>
  );
}

export function Badge({ children, tone = "neutral" }: { children: React.ReactNode; tone?: "neutral" | "good" | "warn" }) {
  return (
    <span
      className={cn(
        "inline-flex rounded-full px-2 py-0.5 text-xs font-medium",
        tone === "neutral" && "bg-[#e7f1fd] text-[#1e4e9c]",
        tone === "good" && "bg-[#e7f6ee] text-[#1d6b45]",
        tone === "warn" && "bg-[#fff5db] text-[#5c4a1a]",
      )}
    >
      {children}
    </span>
  );
}

export function PageHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#12306c]">{title}</h1>
        {description ? <p className="mt-1 max-w-3xl text-sm text-[#5c6b84]">{description}</p> : null}
      </div>
      {action}
    </div>
  );
}

export function ErrorList({ errors }: { errors: string[] }) {
  if (!errors.length) return null;
  return (
    <div className="rounded-xl border border-[#f3c7c7] bg-[#fff1f1] px-3 py-2 text-sm text-[#8a2b2b]">
      {errors.map((error) => (
        <p key={error}>{error}</p>
      ))}
    </div>
  );
}
