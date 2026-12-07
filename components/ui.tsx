import { cn } from "@/lib/utils";
import type { ButtonHTMLAttributes, HTMLAttributes } from "react";

type Variant = "primary" | "white" | "ghost" | "outline";

const variants: Record<Variant, string> = {
  primary: "bg-brand-gradient text-white shadow-lg shadow-brand/25 hover:brightness-110",
  white: "bg-white text-[#f26f30] hover:bg-white/90",
  ghost: "bg-white text-ink border border-line hover:border-brand hover:text-brand",
  outline: "bg-white text-ink border border-line hover:border-brand hover:text-brand",
};

export function Button({ variant = "primary", className, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      className={cn(
        "inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl px-5 py-3 text-[15px] font-bold transition disabled:cursor-not-allowed disabled:opacity-50",
        variants[variant],
        className,
      )}
      {...props}
    />
  );
}

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("rounded-3xl bg-white p-5 text-ink shadow-float md:p-7", className)} {...props} />;
}

export function Chip({ active, className, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { active?: boolean }) {
  return (
    <button
      type="button"
      className={cn(
        "cursor-pointer rounded-xl border px-3 py-2.5 text-sm font-semibold whitespace-nowrap transition md:px-4",
        active ? "border-brand bg-brand text-white shadow-md shadow-brand/25" : "border-line bg-field text-[#57524f] hover:border-brand/50",
        className,
      )}
      {...props}
    />
  );
}

export function Label({ children, hint }: { children: React.ReactNode; hint?: string }) {
  return (
    <div className="mb-2.5 flex items-baseline justify-between">
      <span className="text-sm font-bold text-[#373536]">{children}</span>
      {hint && <span className="text-xs text-mute">{hint}</span>}
    </div>
  );
}

export const fieldClass =
  "w-full rounded-xl border border-line bg-field px-4 py-3.5 text-[15px] text-ink outline-none transition placeholder:text-[#b3ada9] focus:border-brand focus:bg-white focus:ring-4 focus:ring-brand/10";
