"use client";

import { lazy, Suspense, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { TravelImage, type TravelMedia } from "@/components/travel-media";

const AnimatedPhoto = lazy(() => import("./lightbox-photo"));

export function Lightbox({ images }: { images: TravelMedia[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const photo = images[index];
  function next(step: number) {
    setIndex((current) => (current + step + images.length) % images.length);
  }
  if (!photo) return null;
  return <>
    <div className="catalog-grid gallery-grid">
      {images.map((image, position) => <button className="catalog-card-image" type="button" key={position} aria-label={`View photo: ${image.alt}`} onClick={(event) => {
        trigger.current = event.currentTarget;
        setIndex(position);
        setOpen(true);
        dialog.current?.showModal();
      }}><TravelImage media={image} /></button>)}
    </div>
    <dialog ref={dialog} className="lightbox" aria-label="Travel photos" onClose={() => {
      setOpen(false);
      trigger.current?.focus();
    }} onKeyDown={(event) => {
      if (event.key === "ArrowLeft") next(-1);
      if (event.key === "ArrowRight") next(1);
    }}>
      <div className="lightbox-controls">
        <p aria-live="polite">{index + 1} / {images.length}</p>
        <button type="button" autoFocus className="lightbox-control" aria-label="Close" onClick={() => dialog.current?.close()}><X /></button>
      </div>
      {open && <Suspense fallback={<TravelImage media={photo} sizes="(max-width: 1220px) 90vw, 1068px" quality={75} />}>
        <AnimatedPhoto key={index} photo={photo} />
      </Suspense>}
      <div className="lightbox-controls">
        <button type="button" className="lightbox-control" aria-label="Previous photo" onClick={() => next(-1)}><ChevronLeft /></button>
        <p>{photo.caption || photo.alt}</p>
        <button type="button" className="lightbox-control" aria-label="Next photo" onClick={() => next(1)}><ChevronRight /></button>
      </div>
    </dialog>
  </>;
}
