import { SearchX } from "lucide-react";
import { routes } from "@/lib/site";
import { ButtonLink } from "@/components/ui/Button";

export function NotFoundState({ title, description }: { title: string; description: string }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-6 py-24 text-center">
      <span className="grid size-16 place-items-center rounded-2xl bg-slate-100 text-slate-400">
        <SearchX className="size-8" />
      </span>
      <h1 className="mt-5 text-xl font-bold text-ink">{title}</h1>
      <p className="mt-2 max-w-sm text-slate-500">{description}</p>
      <ButtonLink href={routes.shop} className="mt-6">
        Browse what&apos;s near you
      </ButtonLink>
    </div>
  );
}
