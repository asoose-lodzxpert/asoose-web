"use client";

import { cn } from "@/lib/utils";

/** White panel with a heading, used to group form parts. */
export function Section({
  title,
  aside,
  children,
  className,
}: {
  title: string;
  aside?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("rounded-3xl bg-white p-5 ring-1 ring-slate-200/80 sm:p-6", className)}>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="font-bold text-ink">{title}</h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

export function ChoiceCard({
  name,
  checked,
  onChange,
  icon,
  title,
  description,
  note,
  disabled = false,
}: {
  name: string;
  checked: boolean;
  onChange: () => void;
  icon: React.ReactNode;
  title: string;
  description?: string;
  note?: string;
  disabled?: boolean;
}) {
  return (
    <label
      className={cn(
        "flex cursor-pointer items-center gap-3 rounded-2xl p-4 ring-1 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-brand-500",
        checked ? "bg-brand-50/60 ring-2 ring-brand-500" : "ring-slate-200 hover:bg-slate-50",
        disabled && "cursor-not-allowed opacity-60",
      )}
    >
      <input
        type="radio"
        name={name}
        checked={checked}
        onChange={onChange}
        disabled={disabled}
        className="sr-only"
      />
      <span
        className={cn(
          "grid size-10 shrink-0 place-items-center rounded-full",
          checked ? "bg-brand-500 text-white" : "bg-slate-100 text-slate-600",
        )}
      >
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold text-ink">{title}</span>
        {description && <span className="block text-sm text-slate-500">{description}</span>}
        {note && <span className="block text-xs font-medium text-amber-700">{note}</span>}
      </span>
      <span
        aria-hidden
        className={cn(
          "size-5 shrink-0 rounded-full border-2",
          checked ? "border-[6px] border-brand-500" : "border-slate-300",
        )}
      />
    </label>
  );
}
