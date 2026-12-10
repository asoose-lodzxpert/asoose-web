import Link from "next/link";
import { footerNav, siteConfig, socialLinks } from "@/lib/site";
import { Container } from "@/components/ui/Container";
import { Logo } from "@/components/shared/Logo";

export function SiteFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-slate-200 bg-white">
      <Container className="py-16">
        <div className="grid gap-12 lg:grid-cols-[1.4fr_repeat(3,1fr)]">
          <div className="max-w-xs">
            <Logo />
            <p className="mt-4 text-sm leading-relaxed text-slate-600">
              Food, rides, parcels, stays and payments — everything you need, in one app.
            </p>
          </div>

          {footerNav.map((column) => (
            <div key={column.title}>
              <h3 className="text-sm font-semibold text-ink">{column.title}</h3>
              <ul className="mt-4 space-y-3">
                {column.links.map(({ label, href }) => (
                  <li key={label}>
                    <Link href={href} className="text-sm text-slate-600 transition-colors hover:text-brand-600">
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-16 flex flex-col gap-4 border-t border-slate-200 pt-8 text-sm text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <p>
              © {year} {siteConfig.name}. All rights reserved.
            </p>
            <p className="text-xs">
              Get the Asoose app:{" "}
              <a
                href={siteConfig.appDownloadUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-slate-600 underline-offset-2 hover:text-brand-600 hover:underline"
              >
                App Store
              </a>{" "}
              ·{" "}
              <a
                href={siteConfig.appDownloadUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-slate-600 underline-offset-2 hover:text-brand-600 hover:underline"
              >
                Google Play
              </a>
            </p>
          </div>
          {socialLinks.some((s) => s.href) && (
            <div className="flex gap-6">
              {socialLinks.map(
                ({ label, href }) =>
                  href && (
                    <a key={label} href={href} target="_blank" rel="noopener noreferrer" className="transition-colors hover:text-ink">
                      {label}
                    </a>
                  ),
              )}
            </div>
          )}
        </div>
      </Container>
    </footer>
  );
}
