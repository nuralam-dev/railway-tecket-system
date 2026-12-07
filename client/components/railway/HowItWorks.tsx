import Image from "next/image";
import { Armchair, Download, Search, Ticket } from "lucide-react";

// CMP-28: intended flow; current capabilities are explicit.
const steps = [
  { title: "Search Trains", description: "Find your route and a departure that fits your plans.", icon: Search },
  { title: "Select Seats", description: "Choose your class and a comfortable seat for the journey.", icon: Armchair },
  { title: "Book Ticket", description: "Review your journey and complete a simulated payment.", icon: Ticket },
  { title: "Download Ticket", description: "Save your confirmed ticket and get ready to travel.", icon: Download },
];

export function HowItWorks() {
  return (
    <section id="how-it-works" aria-labelledby="steps-title" className="relative isolate scroll-mt-6 overflow-hidden bg-navy text-primary-foreground">
      <Image
        src="/images/bangladesh-train-sunset.jpg"
        alt=""
        fill
        sizes="100vw"
        className="-z-20 object-cover object-left md:object-center"
      />
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-navy/80" />
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-20">
        <div className="mx-auto max-w-2xl text-center">
          <p className="mb-4 text-xs font-semibold uppercase tracking-widest text-primary-foreground/80">Your next journey, simplified</p>
          <h2 id="steps-title" className="text-3xl font-semibold tracking-tight sm:text-4xl">How It Works</h2>
          <p className="mt-4 text-base leading-7 text-primary-foreground/90">From finding your train to holding your ticket, every step brings you closer.</p>
        </div>
        <ol className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {steps.map(({ title, description, icon: Icon }, index) => (
            <li key={title} className="relative flex flex-col rounded-lg border border-primary-foreground/20 bg-primary-foreground/10 p-6 backdrop-blur-md transition-[transform,background-color,border-color] duration-200 hover:-translate-y-1 hover:border-primary-foreground/40 hover:bg-primary-foreground/15 motion-reduce:hover:translate-y-0 motion-reduce:transition-none">
              {index < steps.length - 1 && (
                <span aria-hidden="true" className="pointer-events-none absolute top-14 left-full hidden w-6 border-t border-dashed border-primary-foreground/50 lg:block" />
              )}
              <div className="mb-6 flex items-center justify-between gap-4">
                <span className="inline-flex size-14 items-center justify-center rounded-lg border border-primary-foreground/20 bg-primary-foreground/10">
                  <Icon className="size-6" strokeWidth={1.5} aria-hidden="true" />
                </span>
                <span aria-hidden="true" className="text-3xl font-light tabular-nums text-primary-foreground/60">0{index + 1}</span>
              </div>
              <h3 className="text-lg font-semibold">{title}</h3>
              <p className="mt-3 text-sm leading-6 text-primary-foreground/90">{description}</p>
            </li>
          ))}
        </ol>
        <p className="mx-auto mt-8 max-w-2xl text-center text-xs leading-5 text-primary-foreground/80">A look at the journey ahead. Live search, seat selection, booking and ticket downloads are coming soon. Payments will be simulated.</p>
      </div>
    </section>
  );
}
