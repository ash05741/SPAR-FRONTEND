import { useEffect, useRef, useState } from "react";
import { Map as MapLibreMap, Marker, setWorkerUrl } from "maplibre-gl";
import maplibreWorkerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?url";
import { Compass, Layers, Minus, Plus, Radio, ShieldAlert } from "lucide-react";

// Explicitly point MapLibre GL at the Vite-emitted worker bundle so it loads cleanly in production (Vercel)
setWorkerUrl(maplibreWorkerUrl);
import type { Coordinates, MatchLocationPin, PublicFighterCard } from "../types";
import { MAP_STYLE_DARK, MAP_STYLE_POSITRON } from "../data/mockData";

interface RadarMapProps {
  fighters: PublicFighterCard[];
  center: Coordinates;
  myCoords: Coordinates | null;
  myAvatarUrl: string;
  myCallSign: string;
  currentUserId: string;
  selectedFighterId: string | null;
  onSelectFighter: (fighter: PublicFighterCard) => void;
  onlineCount: number;
  isLiveMode?: boolean;
  socketConnected?: boolean;
  assignedWatcher?: {
    callSign: string;
    coords: Coordinates;
  } | null;
  meetupPin?: MatchLocationPin | null;
}

export function RadarMap({
  fighters,
  center,
  myCoords,
  myAvatarUrl,
  myCallSign,
  currentUserId,
  selectedFighterId,
  onSelectFighter,
  onlineCount,
  isLiveMode = false,
  socketConnected = false,
  assignedWatcher = null,
  meetupPin = null,
}: RadarMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const markersRef = useRef<Map<string, { marker: Marker; element: HTMLButtonElement }>>(
    new Map()
  );
  const youMarkerRef = useRef<Marker | null>(null);
  const watcherMarkerRef = useRef<Marker | null>(null);
  const meetupMarkerRef = useRef<Marker | null>(null);
  const hasFlownToMeRef = useRef(false);
  const onSelectRef = useRef(onSelectFighter);
  onSelectRef.current = onSelectFighter;

  const [styleMode, setStyleMode] = useState<"dark" | "positron">("dark");
  const [mapReady, setMapReady] = useState(false);
  const [mapError, setMapError] = useState<string | null>(null);

  // Initialize MapLibre GL map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const initialCenter: [number, number] = myCoords
      ? [myCoords.lng, myCoords.lat]
      : [center.lng, center.lat];

    const map = new MapLibreMap({
      container: containerRef.current,
      style: MAP_STYLE_DARK,
      center: initialCenter,
      zoom: 14,
      minZoom: 9,
      maxZoom: 18,
      pitch: 12,
      attributionControl: { compact: true },
    });

    if (myCoords) {
      hasFlownToMeRef.current = true;
    }

    map.on("load", () => {
      setMapReady(true);
      setMapError(null);
    });

    map.on("error", (event: { error?: { message?: string } }) => {
      if (event.error?.message?.toLowerCase().includes("style")) {
        setMapError("Map style unreachable — check network connection or swap style URL.");
      }
    });

    mapRef.current = map;

    const handleResize = () => map.resize();
    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("resize", handleResize);
      markersRef.current.forEach(({ marker }) => marker.remove());
      markersRef.current.clear();
      youMarkerRef.current?.remove();
      youMarkerRef.current = null;
      watcherMarkerRef.current?.remove();
      watcherMarkerRef.current = null;
      meetupMarkerRef.current?.remove();
      meetupMarkerRef.current = null;
      hasFlownToMeRef.current = false;
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Swap vector basemap style cleanly when toggled
  const toggleStyle = () => {
    const next = styleMode === "dark" ? "positron" : "dark";
    setStyleMode(next);
    setMapError(null);
    mapRef.current?.setStyle(next === "dark" ? MAP_STYLE_DARK : MAP_STYLE_POSITRON);
  };

  // Fly to user's real GPS location on the FIRST valid myCoords fix
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !myCoords || hasFlownToMeRef.current) return;
    hasFlownToMeRef.current = true;
    map.flyTo({
      center: [myCoords.lng, myCoords.lat],
      zoom: 14,
      duration: 750,
    });
  }, [myCoords]);

  // Render current user's own live "YOU" avatar pin (non-clickable, never opens Challenge)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (!myCoords) {
      youMarkerRef.current?.remove();
      youMarkerRef.current = null;
      return;
    }

    if (youMarkerRef.current) {
      youMarkerRef.current.setLngLat([myCoords.lng, myCoords.lat]);
      const img = youMarkerRef.current.getElement().querySelector("img");
      if (img && img.src !== myAvatarUrl) {
        img.src = myAvatarUrl;
      }
      return;
    }

    const el = document.createElement("div");
    el.className = "spar-you-marker";
    el.style.zIndex = "25";
    el.setAttribute("aria-label", `Your live location (${myCallSign})`);

    const ring = document.createElement("span");
    ring.className = "spar-you-ring";
    el.appendChild(ring);

    const staticRing = document.createElement("span");
    staticRing.className = "spar-you-ring-static";
    el.appendChild(staticRing);

    const core = document.createElement("div");
    core.className = "spar-you-core";

    const avatarBox = document.createElement("div");
    avatarBox.className = "spar-you-avatar";
    const img = document.createElement("img");
    img.src = myAvatarUrl;
    img.alt = myCallSign;
    img.draggable = false;
    avatarBox.appendChild(img);
    core.appendChild(avatarBox);

    const badge = document.createElement("span");
    badge.className = "spar-you-badge";
    badge.textContent = "YOU";
    core.appendChild(badge);

    el.appendChild(core);

    youMarkerRef.current = new Marker({ element: el, anchor: "center" })
      .setLngLat([myCoords.lng, myCoords.lat])
      .addTo(map);
  }, [myCoords, myAvatarUrl, myCallSign]);

  // Sync OTHER nearby fighters' HTML/CSS avatar markers + fuzzed zones + distanceKm badges
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const otherFighters = fighters.filter((f) => f.userId !== currentUserId);
    const existing = markersRef.current;
    const incomingIds = new Set(otherFighters.map((f) => f.userId));

    // Clean up markers for fighters who moved out of range or disconnected
    for (const [id, entry] of existing.entries()) {
      if (!incomingIds.has(id)) {
        entry.marker.remove();
        existing.delete(id);
      }
    }

    otherFighters.forEach((fighter) => {
      const isSelected = fighter.userId === selectedFighterId;
      const distanceText =
        typeof fighter.distanceKm === "number"
          ? `${fighter.distanceKm.toFixed(1)} KM`
          : null;
      const existingEntry = existing.get(fighter.userId);

      if (existingEntry) {
        existingEntry.marker.setLngLat([
          fighter.fuzzedCoords.lng,
          fighter.fuzzedCoords.lat,
        ]);
        existingEntry.element.classList.toggle("is-selected", isSelected);
        existingEntry.element.style.zIndex = isSelected ? "20" : "5";
        existingEntry.element
          .querySelector(".spar-radar-zone-outer")
          ?.classList.toggle("is-selected", isSelected);

        const existingPulse = existingEntry.element.querySelector(
          ".spar-radar-zone-pulse"
        );
        if (isSelected && !existingPulse) {
          const pulse = document.createElement("span");
          pulse.className = "spar-radar-zone spar-radar-zone-pulse";
          existingEntry.element.prepend(pulse);
        } else if (!isSelected && existingPulse) {
          existingPulse.remove();
        }

        const pinWrap = existingEntry.element.querySelector(".spar-pin-wrap");
        let distEl = existingEntry.element.querySelector(".spar-pin-dist");
        if (distanceText && pinWrap) {
          if (!distEl) {
            distEl = document.createElement("span");
            distEl.className = "spar-pin-dist";
            pinWrap.appendChild(distEl);
          }
          distEl.textContent = distanceText;
        } else if (distEl) {
          distEl.remove();
        }
        return;
      }

      const el = document.createElement("button");
      el.type = "button";
      el.className = `spar-radar-marker${isSelected ? " is-selected" : ""}`;
      el.style.zIndex = isSelected ? "20" : "5";
      el.setAttribute("aria-label", `Select fighter ${fighter.callSign}`);

      const outerZone = document.createElement("span");
      outerZone.className = `spar-radar-zone spar-radar-zone-outer${isSelected ? " is-selected" : ""}`;
      el.appendChild(outerZone);

      const midZone = document.createElement("span");
      midZone.className = "spar-radar-zone spar-radar-zone-mid";
      el.appendChild(midZone);

      if (isSelected) {
        const pulse = document.createElement("span");
        pulse.className = "spar-radar-zone spar-radar-zone-pulse";
        el.appendChild(pulse);
      }

      const pinWrap = document.createElement("div");
      pinWrap.className = "spar-pin-wrap";

      const label = document.createElement("span");
      label.className = "spar-pin-label";
      label.textContent = fighter.callSign;
      pinWrap.appendChild(label);

      const head = document.createElement("div");
      head.className = "spar-pin-head";
      const img = document.createElement("img");
      img.src = fighter.avatarUrl;
      img.alt = fighter.callSign;
      img.draggable = false;
      head.appendChild(img);
      pinWrap.appendChild(head);

      const tip = document.createElement("div");
      tip.className = "spar-pin-tip";
      pinWrap.appendChild(tip);

      if (distanceText) {
        const distBadge = document.createElement("span");
        distBadge.className = "spar-pin-dist";
        distBadge.textContent = distanceText;
        pinWrap.appendChild(distBadge);
      }

      el.appendChild(pinWrap);

      el.addEventListener("click", (event) => {
        event.stopPropagation();
        onSelectRef.current(fighter);
      });

      const marker = new Marker({
        element: el,
        anchor: "center",
      })
        .setLngLat([fighter.fuzzedCoords.lng, fighter.fuzzedCoords.lat])
        .addTo(map);

      existing.set(fighter.userId, { marker, element: el });
    });
  }, [fighters, currentUserId, selectedFighterId, myCoords]);

  // Sync assigned Watcher's live moving marker (Rapido-style tracker)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (!assignedWatcher) {
      watcherMarkerRef.current?.remove();
      watcherMarkerRef.current = null;
      return;
    }

    if (watcherMarkerRef.current) {
      watcherMarkerRef.current.setLngLat([
        assignedWatcher.coords.lng,
        assignedWatcher.coords.lat,
      ]);
      const badge = watcherMarkerRef.current
        .getElement()
        .querySelector(".spar-watcher-badge");
      if (badge) {
        badge.textContent = `WATCHER: ${assignedWatcher.callSign}`;
      }
      return;
    }

    const el = document.createElement("div");
    el.className = "spar-watcher-marker";
    el.style.zIndex = "30";

    const pulse = document.createElement("span");
    pulse.className = "spar-watcher-pulse";
    el.appendChild(pulse);

    const badge = document.createElement("div");
    badge.className = "spar-watcher-badge";
    badge.textContent = `WATCHER: ${assignedWatcher.callSign}`;
    el.appendChild(badge);

    watcherMarkerRef.current = new Marker({ element: el, anchor: "center" })
      .setLngLat([assignedWatcher.coords.lng, assignedWatcher.coords.lat])
      .addTo(map);
  }, [assignedWatcher]);

  // Sync neutral meetup pin once Watcher locks location
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (!meetupPin) {
      meetupMarkerRef.current?.remove();
      meetupMarkerRef.current = null;
      return;
    }

    if (meetupMarkerRef.current) {
      meetupMarkerRef.current.setLngLat([meetupPin.lng, meetupPin.lat]);
      meetupMarkerRef.current.getElement().textContent = `PIN: ${meetupPin.label ?? "MEETUP"}`;
      return;
    }

    const el = document.createElement("div");
    el.className = "spar-meetup-pin";
    el.style.zIndex = "28";
    el.textContent = `PIN: ${meetupPin.label ?? "MEETUP"}`;

    meetupMarkerRef.current = new Marker({ element: el, anchor: "center" })
      .setLngLat([meetupPin.lng, meetupPin.lat])
      .addTo(map);
  }, [meetupPin]);

  // Smoothly pan toward selected fighter
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectedFighterId) return;
    const fighter = fighters.find(
      (f) => f.userId === selectedFighterId && f.userId !== currentUserId
    );
    if (!fighter) return;

    map.easeTo({
      center: [fighter.fuzzedCoords.lng, fighter.fuzzedCoords.lat],
      duration: 550,
    });
  }, [selectedFighterId, fighters, currentUserId]);

  const handleZoomIn = () => mapRef.current?.zoomIn({ duration: 250 });
  const handleZoomOut = () => mapRef.current?.zoomOut({ duration: 250 });
  const handleRecenter = () => {
    const target = myCoords ?? center;
    mapRef.current?.flyTo({
      center: [target.lng, target.lat],
      zoom: 14,
      pitch: 12,
      duration: 600,
    });
  };

  const otherCount = fighters.filter((f) => f.userId !== currentUserId).length;

  return (
    <div
      className={[
        "spar-map-container relative w-full h-full bg-[#12132A] overflow-hidden",
        styleMode === "dark" ? "spar-map-arcade" : "",
      ].join(" ")}
    >
      {/* Real MapLibre GL Vector Map Canvas */}
      <div ref={containerRef} className="w-full h-full" />

      {/* Subtle comic vignette border glow over map edges */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 shadow-[inset_0_0_80px_rgba(18,19,42,0.55)]"
      />

      {/* Mobile Online Pill Badge */}
      <div className="lg:hidden absolute top-3 left-3 z-10 bg-[#FFFDF5] border-[2.5px] border-black shadow-[3px_3px_0px_#000] px-2.5 py-1 flex items-center gap-1.5">
        <span className="w-2.5 h-2.5 rounded-full bg-[#22c55e] border border-black animate-pulse" />
        <span className="font-display text-[11px] font-bold uppercase tracking-[0.04em] text-black">
          {onlineCount} WITHIN 10 KM
        </span>
      </div>

      {/* Desktop Tilted Fuzzed Radar Privacy Badge */}
      <div className="hidden lg:block pointer-events-none absolute top-[18%] left-[310px] xl:left-[325px] z-10 -rotate-2">
        <div className="bg-[#FFFDF5] border-[3px] border-black shadow-[4px_4px_0px_#000] px-3 py-1.5 leading-tight">
          <div className="font-display text-[12px] font-bold uppercase tracking-[0.05em] text-black">
            10 KM LIVE RADAR
          </div>
          <div className="font-display text-[10px] font-bold uppercase tracking-[0.06em] text-black/80">
            // ~400m PRIVACY OFFSET
          </div>
        </div>
      </div>

      {/* Custom Neo-Brutalist Map Controls */}
      <div className="absolute top-3 right-3 z-20 flex flex-col gap-2">
        <button
          type="button"
          onClick={handleZoomIn}
          aria-label="Zoom in"
          className="comic-btn cursor-pointer w-9 h-9 bg-[#FFFDF5] flex items-center justify-center hover:bg-[#FFE600]"
        >
          <Plus className="w-4 h-4 text-black" strokeWidth={3} />
        </button>
        <button
          type="button"
          onClick={handleZoomOut}
          aria-label="Zoom out"
          className="comic-btn cursor-pointer w-9 h-9 bg-[#FFFDF5] flex items-center justify-center hover:bg-[#FFE600]"
        >
          <Minus className="w-4 h-4 text-black" strokeWidth={3} />
        </button>
        <button
          type="button"
          onClick={handleRecenter}
          aria-label="Recenter on my GPS location"
          title="Recenter on You"
          className="comic-btn cursor-pointer w-9 h-9 bg-[#00F0FF] flex items-center justify-center hover:bg-[#FFE600]"
        >
          <Compass className="w-4 h-4 text-black" strokeWidth={2.6} />
        </button>
        <button
          type="button"
          onClick={toggleStyle}
          aria-label="Switch map style"
          title={`Style: ${styleMode.toUpperCase()} (click to switch)`}
          className="comic-btn cursor-pointer w-9 h-9 bg-[#FFE600] flex items-center justify-center hover:bg-[#FF3366] hover:text-white"
        >
          <Layers className="w-4 h-4" strokeWidth={2.6} />
        </button>
      </div>

      {/* Live Radar Empty State Pill */}
      {isLiveMode && otherCount === 0 && (
        <div className="pointer-events-none absolute bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-10 bg-[#FFFDF5] border-[3px] border-black shadow-[4px_4px_0px_#000] px-3.5 py-2 flex items-center gap-2 whitespace-nowrap">
          <Radio
            className={[
              "w-4 h-4 shrink-0",
              socketConnected ? "text-[#16a34a] animate-pulse" : "text-[#FF3366]",
            ].join(" ")}
            strokeWidth={2.6}
          />
          <span className="font-display text-[11px] font-bold uppercase tracking-[0.05em]">
            {socketConnected
              ? "LIVE 10 KM RADAR — NO OTHER FIGHTERS NEARBY YET"
              : "RECONNECTING TO RADAR…"}
          </span>
        </div>
      )}

      {/* Initial Loading / Offline Tile Notice */}
      {!mapReady && !mapError && (
        <div className="pointer-events-none absolute bottom-20 lg:bottom-4 left-3 lg:left-[300px] z-10 bg-[#FFE600] border-2 border-black shadow-[3px_3px_0px_#000] px-2.5 py-1 font-display text-[10px] font-bold uppercase tracking-[0.06em]">
          LOADING VECTOR RADAR…
        </div>
      )}

      {mapError && (
        <div className="absolute bottom-20 lg:bottom-4 left-3 lg:left-[300px] z-20 max-w-[300px] bg-[#FF3366] text-white border-[3px] border-black shadow-[4px_4px_0px_#000] px-3 py-2 flex items-start gap-2">
          <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={2.5} />
          <div className="font-display text-[11px] font-bold uppercase leading-snug">
            {mapError}
          </div>
        </div>
      )}
    </div>
  );
}
