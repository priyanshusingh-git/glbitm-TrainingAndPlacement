import Image from "next/image"
import Link from "next/link"
import { ArrowUpRight } from "lucide-react"
import { footerLinks } from "@/data/landing"

export default function Footer() {
  return (
    <footer className="border-t border-white/10 bg-brown-900 px-4 pb-6 pt-12 text-white sm:px-6 lg:px-[max(80px,calc((100vw-1240px)/2))]">
      <div className="mx-auto max-w-[1240px]">
        <h2 className="sr-only">Footer Navigation and Contact</h2>
        <div className="mb-10 grid grid-cols-2 gap-8 md:grid-cols-3 lg:grid-cols-[2fr_1fr_1fr_1.2fr] lg:gap-10">
          <div className="col-span-2 md:col-span-3 lg:col-span-1">
            <Link href="/" className="inline-flex min-h-11 items-center gap-3 no-underline">
              <div className="relative h-10 w-[52px] shrink-0 overflow-hidden rounded-sm border border-white/15 bg-white/5 shadow-[var(--shadow-sm)]">
                <Image
                  src="/glbitm-logo.png"
                  alt="GL Bajaj logo"
                  fill
                  sizes="52px"
                  className="object-cover object-center"
                />
              </div>
              <div>
                <div className="text-[14px] font-semibold leading-[1.15] text-white">GL Bajaj Institute</div>
                <div className="mt-0.5 font-mono text-[9px] uppercase tracking-[0.22em] text-amber-400">
                  Training &amp; Placement
                </div>
              </div>
            </Link>

            <p className="mt-3.5 max-w-[20rem] text-[12px] leading-[1.75] text-white/70">
              {footerLinks.overview}
            </p>

            <div className="mt-4 flex flex-wrap gap-1.5">
              {footerLinks.credentials.map((item) => (
                <span
                  key={item}
                  className="rounded-sm border border-white/12 bg-white/[0.06] px-2.5 py-1 font-mono text-[9.5px] font-medium text-white/85"
                >
                  {item}
                </span>
              ))}
            </div>
          </div>

          <div>
            <h3 className="mb-2.5 font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-amber-400/90">
              Quick Links
            </h3>
            <div className="flex flex-col gap-0.5">
              {footerLinks.quick.map((link) => (
                <Link
                  key={link.name}
                  href={link.href}
                  className="inline-flex min-h-11 items-center text-xs font-medium text-white/75 transition-colors hover:text-amber-400"
                >
                  {link.name}
                </Link>
              ))}
            </div>
          </div>

          <div>
            <h3 className="mb-2.5 font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-amber-400/90">
              Training
            </h3>
            <div className="flex flex-col gap-0.5">
              {footerLinks.training.map((link) =>
                link.external ? (
                  <a
                    key={link.name}
                    href={link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-11 items-center gap-1 text-xs font-medium text-white/75 transition-colors hover:text-amber-400"
                  >
                    <span>{link.name}</span>
                    <ArrowUpRight className="h-3 w-3 text-amber-400" aria-hidden="true" />
                  </a>
                ) : (
                  <Link
                    key={link.name}
                    href={link.href}
                    className="inline-flex min-h-11 items-center text-xs font-medium text-white/75 transition-colors hover:text-amber-400"
                  >
                    {link.name}
                  </Link>
                )
              )}
            </div>
          </div>

          <div className="col-span-2 md:col-span-1 lg:col-span-1">
            <h3 className="mb-2.5 font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-amber-400/90">
              Contact
            </h3>
            <div className="space-y-0.5 text-xs text-white/75">
              <a
                href={`mailto:${footerLinks.contact.email}`}
                className="inline-flex min-h-11 w-full items-center font-mono text-[11.5px] transition-colors hover:text-amber-400"
              >
                {footerLinks.contact.email}
              </a>
              <a
                href={`tel:${footerLinks.contact.phone.replace(/\s+/g, "")}`}
                className="inline-flex min-h-11 w-full items-center font-mono text-[11.5px] transition-colors hover:text-amber-400"
              >
                {footerLinks.contact.phone}
              </a>
              <p className="py-1.5 text-[11.5px] leading-[1.7] text-white/70">{footerLinks.contact.address}</p>
              <a
                href={footerLinks.contact.website}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 w-full items-center gap-1 font-medium transition-colors hover:text-amber-400"
              >
                <span>Visit main website</span>
                <ArrowUpRight className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>

        <div className="flex flex-col items-center gap-3 border-t border-white/10 pt-5 text-center md:flex-row md:justify-between md:text-left">
          <p className="text-[11px] text-white/65">
            © {new Date().getFullYear()} GL Bajaj Institute of Technology &amp; Management. All rights reserved.
          </p>
          <div className="flex items-center gap-5 text-[11px] font-semibold">
            <Link
              href="/login"
              className="inline-flex min-h-11 items-center text-amber-400 transition-colors hover:text-amber-300"
            >
              Portal Login
            </Link>
            <a
              href="https://www.glbitm.org/placements"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center gap-1 text-amber-400 transition-colors hover:text-amber-300"
            >
              <span>Placement Page</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>
    </footer>
  )
}
