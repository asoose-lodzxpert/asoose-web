import Link from "next/link";
import { cn } from "@/lib/utils";
import { Container } from "@/components/ui/Container";

/** Reading text: spaced paragraphs, bulleted lists, emphasised labels. */
const proseClass =
  "space-y-3 leading-relaxed text-slate-600 [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5 [&_strong]:font-semibold [&_strong]:text-ink";

/** Page title block shared by the company, help and legal pages. */
export function InfoHeader({
  eyebrow,
  title,
  intro,
  updated,
}: {
  eyebrow: string;
  title: string;
  intro?: React.ReactNode;
  updated?: string;
}) {
  return (
    <div className="border-b border-slate-100 bg-gradient-to-b from-brand-50/60 to-white">
      <Container className="max-w-4xl py-12 sm:py-16">
        <p className="text-sm font-semibold uppercase tracking-wider text-brand-600">{eyebrow}</p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">{title}</h1>
        {intro && <div className="mt-4 max-w-2xl text-lg leading-relaxed text-slate-600">{intro}</div>}
        {updated && <p className="mt-4 text-sm text-slate-500">Last updated: {updated}</p>}
      </Container>
    </div>
  );
}

export interface DocSection {
  id: string;
  title: string;
  body: React.ReactNode;
}

/** Numbered legal document with a contents list beside it on wide screens. */
export function LegalDocument({ sections }: { sections: DocSection[] }) {
  return (
    <Container className="max-w-4xl py-10 sm:py-14">
      <div className="lg:grid lg:grid-cols-[13rem_1fr] lg:gap-12">
        <nav aria-label="Contents" className="hidden lg:block">
          <ol className="sticky top-24 space-y-2 text-sm">
            {sections.map((section, i) => (
              <li key={section.id}>
                <a href={`#${section.id}`} className="text-slate-500 transition-colors hover:text-brand-600">
                  {i + 1}. {section.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>
        <div className="space-y-10">
          {sections.map((section, i) => (
            <section key={section.id} id={section.id} className="scroll-mt-24">
              <h2 className="text-lg font-bold text-ink">
                {i + 1}. {section.title}
              </h2>
              <div className={cn(proseClass, "mt-3")}>{section.body}</div>
            </section>
          ))}
        </div>
      </div>
    </Container>
  );
}

export function InfoLink({ href, children }: { href: string; children: React.ReactNode }) {
  const external = /^(https?:|mailto:|tel:)/.test(href);
  const className = "font-medium text-brand-700 underline underline-offset-2 hover:text-brand-800";
  return external ? (
    <a href={href} className={className} {...(href.startsWith("http") && { target: "_blank", rel: "noopener noreferrer" })}>
      {children}
    </a>
  ) : (
    <Link href={href} className={className}>
      {children}
    </Link>
  );
}
