"use client";

import { useRef, useState } from "react";
import { LazyMotion, domAnimation, useReducedMotion } from "framer-motion";
import * as m from "framer-motion/m";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { TravelImage, type TravelMedia } from "@/components/travel-media";

export function Lightbox({ images }: { images: TravelMedia[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const [index, setIndex] = useState(0);
  const photo = images[index];
  const reduceMotion = useReducedMotion();
  function next(step: number) {
    setIndex((current) => (current + step + images.length) % images.length);
  }
  if (!photo) return null;
  return <>
    <div className="catalog-grid gallery-grid">
      {images.map((image, position) => <button className="catalog-card-image" type="button" key={position} aria-label={`View photo: ${image.alt}`} onClick={(event) => {
        trigger.current = event.currentTarget;
        setIndex(position);
        dialog.current?.showModal();
      }}><TravelImage media={image} /></button>)}
    </div>
    <dialog ref={dialog} className="lightbox" aria-label="Travel photos" onClose={() => trigger.current?.focus()} onKeyDown={(event) => {
      if (event.key === "ArrowLeft") next(-1);
      if (event.key === "ArrowRight") next(1);
    }}>
      <div className="lightbox-controls">
        <p aria-live="polite">{index + 1} / {images.length}</p>
        <button type="button" autoFocus className="lightbox-control" aria-label="Close" onClick={() => dialog.current?.close()}><X /></button>
      </div>
      <LazyMotion features={domAnimation}>
        <m.div key={index} initial={reduceMotion ? false : { opacity: 0.65 }} animate={{ opacity: 1 }} transition={{ duration: 0.18 }}>
          <TravelImage media={photo} sizes="90vw" />
        </m.div>
      </LazyMotion>
      <div className="lightbox-controls">
        <button type="button" className="lightbox-control" aria-label="Previous photo" onClick={() => next(-1)}><ChevronLeft /></button>
        <p>{photo.caption || photo.alt}</p>
        <button type="button" className="lightbox-control" aria-label="Next photo" onClick={() => next(1)}><ChevronRight /></button>
      </div>
    </dialog>
  </>;
}
