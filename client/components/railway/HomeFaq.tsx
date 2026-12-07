// CMP-29: native disclosures support keyboard and screen readers.
import { ArrowUpRight, MessageCircleQuestion, Plus, TrainFront } from "lucide-react";

const questions = [
  { question: "Can I book a real railway ticket here?", answer: "No. This is an independent Bangladesh railway booking simulation, not an official Bangladesh Railway service. It does not issue real tickets. Live search and the booking flow are not connected yet." },
  { question: "Do I need an account to plan a journey?", answer: "No. Anyone can use the public planner. In the completed simulation, passengers will need to sign in before reserving seats. Existing account registration and sign-in are available now." },
  { question: "Are the popular routes and trains live?", answer: "No. The route cards are realistic synthetic examples. They do not represent current timetables, fares or seat availability. The planner does not check availability or reserve seats." },
  { question: "Which date and currency will journeys use?", answer: "Journey dates and times use Bangladesh time (Asia/Dhaka). When fares are connected, the server will provide whole amounts in BDT. No fare is calculated by this homepage." },
  { question: "Will I need to enter payment details?", answer: "No real payment information is needed. The planned booking flow uses simulated payments only. Never enter real card or mobile banking credentials." },
];

export function HomeFaq() {
  return (
    <section id="faq" aria-labelledby="faq-title" className="grid scroll-mt-6 items-start gap-10 lg:grid-cols-3 lg:gap-12">
      <div className="min-w-0">
        <span className="mb-6 inline-flex size-12 items-center justify-center rounded-lg border border-primary/10 bg-accent text-accent-foreground">
          <MessageCircleQuestion className="size-6" strokeWidth={1.5} aria-hidden="true" />
        </span>
        <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-primary">Before you set off</p>
        <h2 id="faq-title" className="text-3xl leading-tight font-semibold tracking-tight sm:text-4xl">A little clarity.<br />A smoother journey.</h2>
        <p className="mt-4 text-base leading-7 text-muted-foreground">Your questions, answered. Get to know the planner, the simulation and what comes next.</p>
        <div className="mt-8 rounded-lg border border-border bg-muted p-5">
          <div className="flex items-center gap-3">
            <TrainFront className="size-5 shrink-0 text-primary" strokeWidth={1.5} aria-hidden="true" />
            <h3 className="text-sm font-semibold">Have a journey in mind?</h3>
          </div>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">Start with your stations and travel date. No account needed to explore.</p>
          <a href="#search" className="mt-4 inline-flex min-h-6 items-center gap-2 rounded-sm text-sm font-semibold text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring">
            Explore the planner <ArrowUpRight className="size-4" aria-hidden="true" />
          </a>
        </div>
      </div>
      <div className="min-w-0 lg:col-span-2">
        <h3 className="mb-5 text-xs font-semibold uppercase tracking-widest text-muted-foreground">Frequently asked questions</h3>
        <div className="space-y-3">
          {questions.map(({ question, answer }, index) => (
            <details key={question} className="group rounded-lg border border-border bg-card transition-colors duration-200 open:border-primary/25 open:bg-accent/40 hover:border-primary/30 motion-reduce:transition-none">
              <summary className="flex min-h-20 cursor-pointer list-none items-center gap-3 rounded-lg p-4 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring sm:gap-4 sm:p-5 [&::-webkit-details-marker]:hidden">
                <span aria-hidden="true" className="inline-flex size-8 shrink-0 items-center justify-center rounded-md bg-muted text-xs font-medium tabular-nums text-muted-foreground group-open:bg-accent group-open:text-accent-foreground">0{index + 1}</span>
                <span className="flex-1">{question}</span>
                <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground group-open:bg-accent group-open:text-accent-foreground">
                  <Plus className="size-4 transition-transform duration-200 group-open:rotate-45 motion-reduce:transition-none" aria-hidden="true" />
                </span>
              </summary>
              <p className="px-4 pb-5 text-sm leading-7 text-muted-foreground sm:pr-16 sm:pl-17">{answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
