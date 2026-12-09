import { Loader2 } from "lucide-react";

export function PageSpinner({ label = "Loading" }: { label?: string }) {
  return (
    <div role="status" className="grid flex-1 place-items-center py-32">
      <Loader2 className="size-7 animate-spin text-brand-500" aria-hidden />
      <span className="sr-only">{label}</span>
    </div>
  );
}
