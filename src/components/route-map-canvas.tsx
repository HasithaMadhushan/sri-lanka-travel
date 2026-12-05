"use client";

import { LngLatBounds, Map, Marker, NavigationControl, Popup, setWorkerUrl } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useRef, useState } from "react";
import type { MapStop } from "./route-map";

setWorkerUrl(new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).toString());

export default function RouteMapCanvas({ stops, style }: { stops: MapStop[]; style: string }) {
  const container = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading");

  useEffect(() => {
    if (!container.current || !stops.length) return;
    let map: Map;
    try {
      map = new Map({
        container: container.current,
        style,
        center: stops[0].coordinates,
        zoom: 10,
        scrollZoom: false,
        dragRotate: false,
        touchPitch: false,
        cooperativeGestures: true,
      });
    } catch {
      const unavailable = window.setTimeout(() => setStatus("failed"), 0);
      return () => window.clearTimeout(unavailable);
    }

    const timeout = window.setTimeout(() => setStatus((previous) => previous === "loading" ? "failed" : previous), 15000);
    map.addControl(new NavigationControl({ showCompass: false }));
    map.getCanvas().setAttribute("aria-label", "Interactive map of itinerary stops");
    map.once("load", () => {
      window.clearTimeout(timeout);
      const bounds = new LngLatBounds(stops[0].coordinates, stops[0].coordinates);
      const lines: [number, number][][] = [];
      for (const [index, stop] of stops.entries()) {
        bounds.extend(stop.coordinates);
        const previous = stops[index - 1];
        if (previous && previous.position + 1 === stop.position) lines.push([previous.coordinates, stop.coordinates]);
        const button = document.createElement("button");
        button.type = "button";
        button.className = "route-map-pin";
        button.textContent = String(stop.position);
        button.setAttribute("aria-label", `Stop ${stop.position}: ${stop.title}`);
        new Marker({ element: button, anchor: "center" }).setLngLat(stop.coordinates)
          .setPopup(new Popup({ offset: 22, focusAfterOpen: false }).setText(stop.title)).addTo(map);
      }
      if (lines.length) {
        map.addSource("itinerary-stops", {
          type: "geojson",
          data: { type: "Feature", properties: {}, geometry: { type: "MultiLineString", coordinates: lines } },
        });
        map.addLayer({
          id: "itinerary-stops", source: "itinerary-stops", type: "line",
          paint: { "line-color": "#173d32", "line-width": 3, "line-dasharray": [2, 2] },
        });
      }
      map.fitBounds(bounds, { padding: 48, maxZoom: 10, duration: 0 });
      setStatus("ready");
    });
    return () => {
      window.clearTimeout(timeout);
      map.remove();
    };
  }, [stops, style]);

  return <div className="mt-4">
    {status === "loading" && <p role="status">Loading map…</p>}
    {status === "failed" && <p role="status">The map couldn’t load. You can still use the destination links on this page.</p>}
    <div className="h-[min(65vw,26rem)] min-h-64 w-full overflow-hidden border border-[var(--line)] bg-[var(--beige)]"
      ref={container} hidden={status === "failed"} />
  </div>;
}
