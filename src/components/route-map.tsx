"use client";

import dynamic from "next/dynamic";
import { useId, useState } from "react";

export type MapStop = {
  position: number;
  title: string;
  coordinates: [longitude: number, latitude: number];
};

const MapCanvas = dynamic(() => import("./route-map-canvas"), {
  ssr: false,
  loading: () => <p role="status">Loading map…</p>,
});

export function RouteMap({ stops, total, style, sample }: {
  stops: MapStop[];
  total: number;
  style: string;
  sample: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  const id = useId();
  return <div className="mt-5">
    <button
      type="button"
      className="button-solid"
      aria-expanded={expanded}
      aria-controls={id}
      onClick={() => setExpanded(!expanded)}
    >{expanded ? "Hide map" : total === 1 ? "View map" : "View route map"}</button>
    <div id={id} hidden={!expanded}>
      {expanded && <>
        <MapCanvas stops={stops} style={style} />
        {stops.length < total && <p className="text-sm">{stops.length} of {total} stops are shown on the map.</p>}
        {stops.some((stop, index) => index > 0 && stop.position === stops[index - 1].position + 1)
          && <p className="text-sm">Lines show the order of stops. Use a navigation service for road directions.</p>}
        {sample && <p className="text-sm">Sample map pins from <a href="https://www.geonames.org/export/">GeoNames</a>.</p>}
      </>}
    </div>
  </div>;
}
