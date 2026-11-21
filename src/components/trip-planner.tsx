"use client";

import { ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { travelStyles } from "@/lib/inquiry-schema";

export function TripPlanner({ destinations, today }: { destinations: { slug: string; title: string }[]; today: string }) {
  const [arrival, setArrival] = useState("");
  const nextDay = arrival ? new Date(Date.parse(arrival) + 86_400_000).toISOString().slice(0, 10) : today;
  return <form action="/contact" method="get" className="filter-bar trip-planner">
    <label>Destination<select name="destination"><option value="">Anywhere in Sri Lanka</option>{destinations.map(({ slug, title }) => <option key={slug} value={slug}>{title}</option>)}</select></label>
    <label>Arrival<input required type="date" name="arrival" min={today} value={arrival} onChange={(event) => setArrival(event.target.value)} /></label>
    <label>Departure<input required type="date" name="departure" min={nextDay} /></label>
    <label>Travelers<input required name="travelers" type="number" min="1" max="50" defaultValue="2" /></label>
    <label>Travel style<select name="style">{travelStyles.map((style) => <option key={style}>{style}</option>)}</select></label>
    <Button className="button-solid whitespace-normal" type="submit">Plan my trip <ArrowUpRight aria-hidden size={16} /></Button>
  </form>;
}
