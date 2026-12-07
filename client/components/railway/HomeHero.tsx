// CMP-25/CMP-04: illustrative banner with the existing journey planner.
import Image from "next/image";
import { MapPin } from "lucide-react";
import { SearchCard } from "@/components/railway/SearchCard";

export function HomeHero() {
  return (
    <section aria-labelledby="home-title" className="relative isolate bg-navy text-primary-foreground">
      <Image
        src="/images/bangladesh-train-2.jpg"
        alt=""
        fill
        priority
        sizes="100vw"
        className="-z-20 object-cover object-left md:object-center"
      />
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-navy/65" />
      <div className="mx-auto max-w-6xl space-y-8 px-4 py-10 sm:px-6 md:space-y-10 md:py-16">
        <div className="max-w-2xl">
          <p className="mb-4 flex items-center gap-2 text-xs font-medium uppercase tracking-widest">
            <MapPin className="size-4" aria-hidden="true" /> Explore Bangladesh by rail
          </p>
          <h1 id="home-title" className="text-3xl leading-tight font-semibold tracking-tight sm:text-4xl">
            A little planning.<br />A whole new journey.
          </h1>
          <p className="mt-5 max-w-xl text-base leading-7 text-primary-foreground/90">
            From the bustle of Dhaka to the tea gardens of Sylhet, start your next journey in one simple place.
          </p>
          <p className="mt-4 text-xs leading-5 text-primary-foreground/90">
            Bangladesh railway simulation · Synthetic data only
          </p>
        </div>
        <SearchCard />
      </div>
    </section>
  );
}
