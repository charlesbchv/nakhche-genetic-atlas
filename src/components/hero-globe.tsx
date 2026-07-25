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
// lat/lng = real geographic coords (socle on the globe surface).
// pinLat/pinLng = spread-out display coords (flag image above) so all 3 are visible.
const MARKERS: GlobeMarker[] = [
  { lat: 43.2289, lng: 44.7719, pinLat: 44.5,  pinLng: 42.0,  src: "/assets/flags/ingushetia.png", label: "Nazran — Ingushetia" },
  { lat: 43.3178, lng: 45.6949, pinLat: 44.5,  pinLng: 48.5,  src: "/assets/flags/chechnya.png",   label: "Grozny — Chechnya" },
  { lat: 42.35,   lng: 45.62,   pinLat: 40.0,  pinLng: 45.2,  src: "/assets/flags/batsbi.jpg",     label: "Tusheti (Batsbi) — Georgia" },
  { lat: 41.0082, lng: 28.9784, src: "/assets/logo/logo.png",    label: "Istanbul" },
  { lat: 31.9539, lng: 35.9106, src: "/assets/logo/logo.png",    label: "Amman" },
  { lat: 55.7558, lng: 37.6173, src: "/assets/logo/logo.png",    label: "Moscow" },
  { lat: 52.52,   lng: 13.405,  src: "/assets/logo/logo.png",    label: "Berlin" }
];

interface HeroGlobeProps {
  onMarkerClick?: (marker: GlobeMarker) => void;
}

export const HeroGlobe = ({ onMarkerClick }: HeroGlobeProps) => (
  <div className="relative aspect-square w-full max-w-[580px] lg:max-w-[620px]">
    <Globe3D
      className="h-[480px] sm:h-[560px] lg:h-[600px] w-full"
      markers={MARKERS}
      onMarkerClick={onMarkerClick}
      config={{
        backgroundColor: null,
        atmosphereColor: "#6ea8ff",
        atmosphereIntensity: 14,
        bumpScale: 4,
        autoRotateSpeed: 0.4,
        enableZoom: true,
        enablePan: false,
        minDistance: 3.5,
        maxDistance: 15,
        initialRotation: { x: 0.38, y: -2.36 }
      }}
    />
  </div>
);
