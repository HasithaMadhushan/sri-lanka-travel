"use client";

import { LazyMotion, domAnimation, useReducedMotion } from "framer-motion";
import * as m from "framer-motion/m";
import { TravelImage, type TravelMedia } from "@/components/travel-media";

export default function LightboxPhoto({ photo }: { photo: TravelMedia }) {
  const reduceMotion = useReducedMotion();
  return <LazyMotion features={domAnimation}>
    <m.div initial={reduceMotion ? false : { opacity: 0.65 }} animate={{ opacity: 1 }} transition={{ duration: 0.18 }}>
      <TravelImage media={photo} sizes="(max-width: 1220px) 90vw, 1068px" quality={75} />
    </m.div>
  </LazyMotion>;
}
