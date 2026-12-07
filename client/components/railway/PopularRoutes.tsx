// CMP-26: static synthetic examples, never live schedules or availability.
import Image from "next/image";
import { ArrowRight, ArrowUpRight, MapPin, TrainFront } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { popularRoutes } from "@/lib/home-data";

export function PopularRoutes() {
  return (
    <section id="popular-routes" aria-labelledby="routes-title" className="scroll-mt-6">
      <div className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-primary">Find your next destination</p>
          <h2 id="routes-title" className="text-3xl font-semibold tracking-tight sm:text-4xl">Popular Routes</h2>
          <p className="mt-4 text-base leading-7 text-muted-foreground">From tea gardens to riverside cities, find a little inspiration for your next journey.</p>
        </div>
        <span className="inline-flex shrink-0 items-center gap-2 self-start rounded-full border border-border bg-muted px-4 py-2 text-xs font-medium text-muted-foreground sm:self-auto">
          <MapPin className="size-4 text-primary" aria-hidden="true" /> Explore Bangladesh
        </span>
      </div>
      <p className="mb-6 text-xs leading-5 text-muted-foreground">Synthetic journey examples for inspiration. Schedules, fares and seat availability are not live.</p>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{popularRoutes.map((route) => (
        <Card key={`${route.from}-${route.to}`} className="group gap-0 py-0 ring-border transition-shadow duration-200 hover:ring-primary/30 focus-within:ring-primary/40 motion-reduce:transition-none">
          <div className="relative aspect-3/2 overflow-hidden border-b border-border bg-muted">
            <Image
              src={route.image}
              alt={route.imageAlt}
              fill
              loading="lazy"
              sizes="(min-width: 1152px) 352px, (min-width: 1024px) calc((100vw - 96px) / 3), (min-width: 640px) calc((100vw - 72px) / 2), calc(100vw - 32px)"
              className="object-cover transition-transform duration-200 group-hover:scale-105 group-focus-within:scale-105 motion-reduce:scale-100 motion-reduce:transition-none"
            />
            <span className="absolute top-4 left-4 inline-flex items-center gap-2 rounded-full border border-border bg-card/95 px-3 py-2 text-xs font-medium text-card-foreground">
              <MapPin className="size-3 text-primary" aria-hidden="true" />{route.to}
            </span>
          </div>
          <CardContent className="flex flex-1 flex-col p-5">
            <h3 className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 text-sm font-semibold xl:text-base">
              <span className="min-w-0 break-words"><span className="mb-1 block text-xs font-normal text-muted-foreground">From</span>{route.from}</span>
              <span className="inline-flex size-8 items-center justify-center rounded-full bg-accent text-accent-foreground"><ArrowRight className="size-4" aria-hidden="true" /><span className="sr-only">to</span></span>
              <span className="min-w-0 text-right break-words"><span className="mb-1 block text-xs font-normal text-muted-foreground">To</span>{route.to}</span>
            </h3>
            <p className="mt-4 min-h-12 text-sm leading-6 text-muted-foreground">{route.description}</p>
            <div className="mt-5 flex items-center gap-3 border-t border-border pt-4">
              <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-md bg-muted text-primary"><TrainFront className="size-4" strokeWidth={1.5} aria-hidden="true" /></span>
              <p className="text-sm font-medium"><span className="mb-1 block text-xs font-normal text-muted-foreground">Example train</span>{route.train}</p>
            </div>
            <a href="#search" className="mt-5 inline-flex min-h-11 items-center justify-between gap-2 rounded-md border border-primary/15 bg-accent px-4 py-3 text-sm font-semibold text-accent-foreground transition-colors duration-200 hover:border-primary hover:bg-primary hover:text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring motion-reduce:transition-none">Plan a journey<span className="sr-only"> inspired by {route.from} to {route.to}</span>
              <ArrowUpRight className="size-4 shrink-0" aria-hidden="true" />
            </a>
          </CardContent>
        </Card>
      ))}</div>
    </section>
  );
}
