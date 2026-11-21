"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { useState } from "react";

export const publicLinks = [
  ["About", "/about"], ["Destinations", "/destinations"],
  ["Journeys", "/tours"], ["Experiences", "/experiences"], ["Gallery", "/gallery"],
] as const;

export function TravelHeader({ brand, demo }: { brand: string; demo: boolean }) {
  const path = usePathname();
  const [openPath, setOpenPath] = useState("");
  const open = openPath === path;

  return (
    <header className="travel-header">
      <div className="shell header-inner">
        <Link href="/" className="brand" onClick={() => setOpenPath("")}><span className="brand-mark" aria-hidden="true">S</span>{brand}</Link>
        <button type="button" className="mobile-toggle" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} aria-controls="travel-navigation" onClick={() => setOpenPath(open ? "" : path)}>
          {open ? <X aria-hidden /> : <Menu aria-hidden />}
        </button>
        <nav id="travel-navigation" aria-label="Main navigation" className={open ? "open" : ""} onKeyDown={(event) => {
          if (event.key === "Escape") {
            setOpenPath("");
            event.currentTarget.parentElement?.querySelector<HTMLButtonElement>(".mobile-toggle")?.focus();
          }
        }}>
          {publicLinks.map(([label, href]) => (
            <Link key={href} href={href} aria-current={path === href ? "page" : undefined} onClick={() => setOpenPath("")}>{label}</Link>
          ))}
          {!demo && <Link className="header-cta" href="/contact" onClick={() => setOpenPath("")}>Plan a trip <ArrowUpRight size={16} aria-hidden /></Link>}
        </nav>
      </div>
    </header>
  );
}
