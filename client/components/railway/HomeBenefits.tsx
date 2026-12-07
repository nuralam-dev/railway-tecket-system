// CMP-27: homepage benefits, with no unimplemented service guarantees.
import Image from "next/image";
import { Armchair, MousePointer2, ShieldCheck, Ticket } from "lucide-react";

const benefits = [
  { icon: MousePointer2, title: "Easy Booking", description: "Start with your stations and travel date in the public journey planner.", upcoming: false },
  { icon: ShieldCheck, title: "Secure Reservations", description: "Planned seat holds will keep your selection reserved while you complete a simulated booking.", upcoming: true },
  { icon: Armchair, title: "Seat Selection", description: "Explore the planned seat map and choose your class and preferred available seat.", upcoming: true },
  { icon: Ticket, title: "Digital Tickets", description: "Downloadable tickets are planned for confirmed simulated bookings.", upcoming: true },
];

export function HomeBenefits() {
  return (
    <section aria-labelledby="benefits-title" className="rounded-lg bg-muted p-4 sm:p-8 lg:p-10">
      <div className="grid items-center gap-8 lg:grid-cols-2 lg:gap-12">
        <figure className="min-w-0">
          <div className="relative aspect-[4/3] overflow-hidden rounded-lg bg-border lg:aspect-[4/5]">
            <Image
              src="/images/Modern Train Cabin with Scenic Views.png"
              alt="Modern train cabin with blue seats and countryside views through large windows"
              fill
              sizes="(min-width: 1152px) 488px, (min-width: 1024px) 42vw, (min-width: 640px) calc(100vw - 112px), calc(100vw - 64px)"
              className="object-cover"
            />
          </div>
          <figcaption className="mt-3 text-xs leading-5 text-muted-foreground">A little travel inspiration. Illustrative interior, not an offered service.</figcaption>
        </figure>
        <div className="min-w-0">
          <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-primary">Thoughtfully planned, step by step</p>
          <h2 id="benefits-title" className="text-3xl font-semibold tracking-tight sm:text-4xl">Why Choose Us</h2>
          <p className="mt-4 max-w-xl text-base leading-7 text-muted-foreground">A simpler way to plan your next rail journey, with thoughtful details from the first search to the final ticket.</p>
          <ul className="mt-8 grid gap-4 sm:grid-cols-2">
            {benefits.map(({ icon: Icon, title, description, upcoming }) => (
              <li key={title} className="rounded-lg border border-border/70 p-4 transition-colors duration-200 hover:border-primary/30 hover:bg-card motion-reduce:transition-none">
                <span className="mb-4 inline-flex size-12 items-center justify-center rounded-md bg-accent text-accent-foreground">
                  <Icon className="size-6" strokeWidth={1.5} aria-hidden="true" />
                </span>
                <h3 className="text-base font-semibold">{title}</h3>
                <p className="mt-1 text-xs font-medium text-muted-foreground">{upcoming ? "Coming soon" : "Planner available"}</p>
                <p className="mt-3 text-sm leading-6 text-muted-foreground">{description}</p>
              </li>
            ))}
          </ul>
          <p className="mt-6 text-xs leading-5 text-muted-foreground">Built as a railway booking simulation. No real payments are taken or real railway tickets issued.</p>
        </div>
      </div>
    </section>
  );
}
