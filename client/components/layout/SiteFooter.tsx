// CMP-30: public footer; account links remain in the session-aware header.
import Link from "next/link";
import { ArrowRight, ArrowUp, ArrowUpRight, FlaskConical, MapPin, TrainFront } from "lucide-react";

const exploreLinks = [
  { href: "/#search", label: "Plan a journey" },
  { href: "/#popular-routes", label: "Popular routes" },
  { href: "/#how-it-works", label: "How it works" },
  { href: "/#faq", label: "FAQs" },
];

export function SiteFooter() {
  return (
    <footer className="mt-8 bg-navy text-primary-foreground">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col items-start justify-between gap-6 border-b border-primary-foreground/15 py-12 md:flex-row md:items-center md:gap-12 md:py-16">
          <div className="max-w-2xl">
            <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-primary-foreground/70">A new view, a new journey</p>
            <h2 className="text-2xl leading-tight font-semibold tracking-tight sm:text-3xl">A little planning.<br />So much to explore.</h2>
            <p className="mt-4 text-sm leading-6 text-primary-foreground/80">Find inspiration across Bangladesh and start with a simple journey plan.</p>
          </div>
          <Link href="/#search" className="inline-flex min-h-12 shrink-0 items-center justify-center gap-6 rounded-lg border border-primary-foreground/20 bg-card px-6 py-3 text-sm font-semibold text-card-foreground transition-colors duration-200 hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary-foreground motion-reduce:transition-none">
            Explore the planner <ArrowUpRight className="size-5" aria-hidden="true" />
          </Link>
        </div>
        <div className="grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-5 lg:gap-12">
          <div className="sm:col-span-2 lg:col-span-2">
            <Link href="/" className="inline-flex min-h-12 max-w-sm items-center gap-3 rounded-md text-base leading-6 font-semibold focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary-foreground">
              <span className="inline-flex size-12 shrink-0 items-center justify-center rounded-lg border border-primary-foreground/20 bg-primary-foreground/10"><TrainFront className="size-6" strokeWidth={1.5} aria-hidden="true" /></span>
              Railway Ticket<br />Booking System
            </Link>
            <p className="mt-5 max-w-sm text-sm leading-7 text-primary-foreground/75">From city streets to quieter horizons, a simpler start to your next journey across Bangladesh.</p>
            <p className="mt-5 flex items-center gap-2 text-xs text-primary-foreground/70"><MapPin className="size-4" aria-hidden="true" /> Inspired by Bangladesh. Built for learning.</p>
          </div>
          <nav aria-label="Footer" className="min-w-0">
            <h2 className="mb-4 text-xs font-semibold uppercase tracking-widest text-primary-foreground/70">Explore</h2>
            <ul className="space-y-1">
              {exploreLinks.map(({ href, label }) => (
                <li key={href}><Link href={href} className="group inline-flex min-h-10 items-center gap-2 rounded-sm text-sm text-primary-foreground/80 transition-colors duration-200 hover:text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary-foreground motion-reduce:transition-none">
                  {label}<ArrowRight className="size-3 opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100 motion-reduce:transition-none" aria-hidden="true" />
                </Link></li>
              ))}
            </ul>
          </nav>
          <div className="rounded-lg border border-primary-foreground/15 bg-primary-foreground/5 p-5 lg:col-span-2">
            <div className="mb-4 flex items-center gap-3">
              <FlaskConical className="size-5 shrink-0 text-primary-foreground/80" strokeWidth={1.5} aria-hidden="true" />
              <h2 className="text-sm font-semibold">A project for the journey</h2>
            </div>
            <p className="text-sm leading-7 text-primary-foreground/80">Independent educational simulation. Not affiliated with Bangladesh Railway.</p>
            <p className="mt-3 text-xs leading-6 text-primary-foreground/70">Synthetic data only. No real tickets or payments.</p>
          </div>
        </div>
        <div className="flex flex-col items-start justify-between gap-4 border-t border-primary-foreground/15 py-6 text-xs leading-5 text-primary-foreground/70 sm:flex-row sm:items-center">
          <p>Explore thoughtfully. Travel inspired.</p>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <a href="/images/CREDITS.txt" className="inline-flex min-h-8 items-center gap-2 rounded-sm underline-offset-4 transition-colors duration-200 hover:text-primary-foreground hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary-foreground motion-reduce:transition-none">Photography credits and license <ArrowUpRight className="size-3" aria-hidden="true" /></a>
            <a href="#main-content" className="inline-flex min-h-8 items-center gap-2 rounded-sm transition-colors duration-200 hover:text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary-foreground motion-reduce:transition-none">Back to top <span className="inline-flex size-8 items-center justify-center rounded-full border border-primary-foreground/20"><ArrowUp className="size-4" aria-hidden="true" /></span></a>
          </div>
        </div>
      </div>
    </footer>
  );
}
