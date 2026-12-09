import { CircleAlert, CircleCheck, Info } from "lucide-react";
import { cn } from "@/lib/utils";

type Tone = "error" | "success" | "info";

const tones: Record<Tone, { className: string; icon: typeof Info }> = {
  error: { className: "bg-red-50 text-red-800 ring-red-200", icon: CircleAlert },
  success: { className: "bg-emerald-50 text-emerald-800 ring-emerald-200", icon: CircleCheck },
  info: { className: "bg-brand-50 text-brand-800 ring-brand-200", icon: Info },
};

export function Alert({
  tone = "info",
  children,
  className,
}: {
  tone?: Tone;
  children: React.ReactNode;
  className?: string;
}) {
  const { className: toneClass, icon: Icon } = tones[tone];

  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cn("flex gap-3 rounded-xl p-3.5 text-sm ring-1 ring-inset", toneClass, className)}
    >
      <Icon className="mt-px size-[18px] shrink-0" aria-hidden />
      <div className="min-w-0">{children}</div>
    </div>
  );
}
