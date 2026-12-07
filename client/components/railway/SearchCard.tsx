"use client";

// CMP-04: local planner; the future API must revalidate all inputs.
import { useRef, useState, type FormEvent } from "react";
import { ArrowLeftRight, Search, TrainFront } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { stations } from "@/lib/home-data";

function dhakaToday() {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Dhaka", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date());
  const part = (name: string) => parts.find((entry) => entry.type === name)?.value;
  return `${part("year")}-${part("month")}-${part("day")}`;
}

export function SearchCard() {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [date, setDate] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  const formRef = useRef<HTMLFormElement>(null);
  const selectClass = "h-12 w-full min-w-0 rounded-lg border border-input bg-card px-3 text-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring aria-invalid:border-destructive md:text-sm";

  function clearFeedback() {
    setErrors({});
    setMessage("");
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next: Record<string, string> = {};
    if (!stations.some((station) => station === from)) next.from = "Choose a departure station.";
    if (!stations.some((station) => station === to)) next.to = "Choose a destination station.";
    else if (from === to) next.to = "Choose a different destination.";
    if (!date) next.date = "Choose your journey date.";
    else if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date < dhakaToday()) next.date = "Choose today or a future date in Asia/Dhaka.";
    setErrors(next);
    setMessage("");
    if (Object.keys(next).length) {
      formRef.current?.querySelector<HTMLElement>(`[name="${Object.keys(next)[0]}"]`)?.focus();
      return;
    }
    setMessage(`Your journey: ${from} to ${to}, ${date} (Asia/Dhaka). Live train search is not connected yet. No availability has been checked and no seats have been reserved.`);
  }

  return (
    <section id="search" aria-labelledby="search-title" className="scroll-mt-6">
      <Card className="py-6 ring-border">
        <CardContent>
          <div className="mb-6 flex items-start gap-3">
            <TrainFront className="mt-1 size-5 shrink-0 text-primary" aria-hidden="true" />
            <div>
              <h2 id="search-title" className="text-xl font-semibold">Where would you like to go?</h2>
              <p id="search-hint" className="mt-1 text-sm text-muted-foreground">Plan a one-way journey. Live schedules and booking are coming later.</p>
            </div>
          </div>
          <form ref={formRef} onSubmit={submit} noValidate aria-describedby="search-hint" className="grid items-start gap-4 md:grid-cols-2 lg:grid-cols-12">
            <div className="space-y-2 lg:col-span-3">
              <Label htmlFor="from">From</Label>
              <select id="from" name="from" value={from} required aria-invalid={Boolean(errors.from)} aria-describedby={errors.from ? "from-error" : undefined} onChange={(event) => { setFrom(event.target.value); clearFeedback(); }} className={selectClass}>
                <option value="">Departure station</option>
                {stations.map((station) => <option key={station}>{station}</option>)}
              </select>
              {errors.from && <p id="from-error" className="text-sm text-destructive">{errors.from}</p>}
            </div>
            <div className="lg:col-span-1 lg:pt-5">
              <Button type="button" variant="outline" className="h-12 w-full" aria-label="Swap departure and destination" onClick={() => { setFrom(to); setTo(from); clearFeedback(); }}>
                <ArrowLeftRight aria-hidden="true" />
                <span className="lg:sr-only">Swap stations</span>
              </Button>
            </div>
            <div className="space-y-2 lg:col-span-3">
              <Label htmlFor="to">To</Label>
              <select id="to" name="to" value={to} required aria-invalid={Boolean(errors.to)} aria-describedby={errors.to ? "to-error" : undefined} onChange={(event) => { setTo(event.target.value); clearFeedback(); }} className={selectClass}>
                <option value="">Destination station</option>
                {stations.map((station) => <option key={station}>{station}</option>)}
              </select>
              {errors.to && <p id="to-error" className="text-sm text-destructive">{errors.to}</p>}
            </div>
            <div className="min-w-0 space-y-2 lg:col-span-3">
              <Label htmlFor="journey-date">Journey date</Label>
              <Input id="journey-date" name="date" type="date" required value={date} aria-invalid={Boolean(errors.date)} aria-describedby={errors.date ? "date-hint date-error" : "date-hint"} onChange={(event) => { setDate(event.target.value); clearFeedback(); }} onFocus={(event) => { event.currentTarget.min = dhakaToday(); }} className="h-12 bg-card" />
              <p id="date-hint" className="text-xs text-muted-foreground">Bangladesh time (Asia/Dhaka)</p>
              {errors.date && <p id="date-error" className="text-sm text-destructive">{errors.date}</p>}
            </div>
            <Button type="submit" className="h-12 gap-2 md:col-span-2 lg:col-span-2 lg:mt-5">
              <Search aria-hidden="true" />Search trains
            </Button>
          </form>
          <div aria-live="polite" aria-atomic="true">
            {Object.keys(errors).length > 0 && <p className="mt-4 text-sm text-destructive">Please check the highlighted fields.</p>}
            {message && <p className="mt-4 rounded-md border border-border bg-muted p-4 text-sm leading-6">{message}</p>}
          </div>
        </CardContent>
      </Card>
    </section>
  );
}
