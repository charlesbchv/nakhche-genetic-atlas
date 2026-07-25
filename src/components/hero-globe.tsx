"use client";

import dynamic from "next/dynamic";
import type { GlobeMarker } from "@/components/ui/3d-globe";

// WebGL can't render on the server — load the globe only on the client.
const Globe3D = dynamic(() => import("@/components/ui/3d-globe").then((m) => m.Globe3D), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center">
      <div className="h-40 w-40 animate-pulse rounded-full bg-zinc-200/70 dark:bg-zinc-800/60" />
    </div>
  )
});

// Nakh homelands and major diaspora hubs.
const MARKERS: GlobeMarker[] = [
  { lat: 43.3178, lng: 45.6949, src: "/assets/flags/chechnya.png", label: "Grozny — Chechnya" },
  { lat: 43.2289, lng: 44.7719, src: "/assets/flags/ingushetia.png", label: "Nazran — Ingushetia" },
  { lat: 42.35, lng: 45.62, src: "/assets/logo/logo.png", label: "Tusheti — Georgia" },
  { lat: 41.0082, lng: 28.9784, src: "/assets/logo/logo.png", label: "Istanbul" },
  { lat: 31.9539, lng: 35.9106, src: "/assets/logo/logo.png", label: "Amman" },
  { lat: 55.7558, lng: 37.6173, src: "/assets/logo/logo.png", label: "Moscow" },
  { lat: 52.52, lng: 13.405, src: "/assets/logo/logo.png", label: "Berlin" }
];

export const HeroGlobe = () => (
  <div className="relative aspect-square w-full max-w-[520px]">
    <Globe3D
      markers={MARKERS}
      config={{
        backgroundColor: null,
        atmosphereColor: "#6ea8ff",
        atmosphereIntensity: 14,
        bumpScale: 4,
        autoRotateSpeed: 0.4,
        enableZoom: false,
        enablePan: false,
        initialRotation: { x: 0.35, y: -1.2 }
      }}
    />
  </div>
);
