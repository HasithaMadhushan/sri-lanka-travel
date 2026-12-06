"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { useEffect, useState } from "react";
import { BrandMark } from "@/components/brand-mark";
import type { TravelMedia } from "@/components/travel-media";

export const publicLinks = [
  ["Home", "/"], ["About", "/about"], ["Destinations", "/destinations"],
  ["Tours", "/tours"], ["Experiences", "/experiences"], ["Gallery", "/gallery"], ["Contact", "/contact"],
] as const;

export function TravelHeader({ brand, brandMark }: { brand: string; brandMark?: TravelMedia }) {
  const path = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [openPath, setOpenPath] = useState("");
  const open = openPath === path;
  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 20);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  return (
    <header className={`travel-header ${path === "/" && !scrolled && !open ? "transparent" : ""}`}>
      <div className="shell header-inner">
        <Link href="/" className="brand" onClick={() => setOpenPath("")}><BrandMark media={brandMark} /><span>{brand}</span></Link>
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
          <Link className="header-cta" href="/contact" onClick={() => setOpenPath("")}>Book your trip <ArrowUpRight size={16} aria-hidden /></Link>
        </nav>
      </div>
    </header>
  );
}
