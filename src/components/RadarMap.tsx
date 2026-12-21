import { useEffect, useRef, useState } from "react";
import { Map as MapLibreMap, Marker } from "maplibre-gl";
import { Compass, Layers, Minus, Plus, Radio, ShieldAlert } from "lucide-react";
import type { Coordinates, MatchLocationPin, PublicFighterCard } from "../types";
import { MAP_STYLE_DARK, MAP_STYLE_POSITRON } from "../data/mockData";

interface RadarMapProps {
  fighters: PublicFighterCard[];
  center: Coordinates;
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
  const watcherMarkerRef = useRef<Marker | null>(null);
  const meetupMarkerRef = useRef<Marker | null>(null);
  const onSelectRef = useRef(onSelectFighter);
  onSelectRef.current = onSelectFighter;

  const [styleMode, setStyleMode] = useState<"dark" | "positron">("dark");
  const [mapReady, setMapReady] = useState(false);
  const [mapError, setMapError] = useState<string | null>(null);

  // Initialize MapLibre GL map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = new MapLibreMap({
      container: containerRef.current,
      style: MAP_STYLE_DARK,
      center: [center.lng, center.lat],
      zoom: 13.6,
      minZoom: 10,
      maxZoom: 18,
      pitch: 12,
      attributionControl: { compact: true },
    });

    map.on("load", () => {
      setMapReady(true);
      setMapError(null);
    });

    map.on("error", (event: { error?: { message?: string } }) => {
      // Only surface fatal style load errors so individual missing glyphs/tiles don't alarm users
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
      watcherMarkerRef.current?.remove();
      watcherMarkerRef.current = null;
      meetupMarkerRef.current?.remove();
      meetupMarkerRef.current = null;
      map.remove();
      mapRef.current = null;
    };
  }, [center.lat, center.lng]);

  // Swap vector basemap style cleanly when toggled
  const toggleStyle = () => {
    const next = styleMode === "dark" ? "positron" : "dark";
    setStyleMode(next);
    setMapError(null);
    mapRef.current?.setStyle(next === "dark" ? MAP_STYLE_DARK : MAP_STYLE_POSITRON);
  };

  // Sync fighter HTML/CSS avatar markers + translucent fuzzed radar zone circles
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const existing = markersRef.current;
    const incomingIds = new Set(fighters.map((f) => f.userId));

    // Remove markers that left the radar
    for (const [id, entry] of existing.entries()) {
      if (!incomingIds.has(id)) {
        entry.marker.remove();
        existing.delete(id);
      }
    }

    fighters.forEach((fighter) => {
      const isSelected = fighter.userId === selectedFighterId;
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
        return;
      }

      // Build custom HTML/CSS fighter radar marker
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
  }, [fighters, selectedFighterId]);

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

  // Smoothly pan toward selected fighter without jarring zoom shifts
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectedFighterId) return;
    const fighter = fighters.find((f) => f.userId === selectedFighterId);
    if (!fighter) return;

    map.easeTo({
      center: [fighter.fuzzedCoords.lng, fighter.fuzzedCoords.lat],
      duration: 550,
    });
  }, [selectedFighterId, fighters]);

  const handleZoomIn = () => mapRef.current?.zoomIn({ duration: 250 });
  const handleZoomOut = () => mapRef.current?.zoomOut({ duration: 250 });
  const handleRecenter = () =>
    mapRef.current?.flyTo({
      center: [center.lng, center.lat],
      zoom: 13.6,
      pitch: 12,
      duration: 600,
    });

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

      {/* Mobile Online Pill Badge (matches screenshot top-left pill) */}
      <div className="lg:hidden absolute top-3 left-3 z-10 bg-[#FFFDF5] border-[2.5px] border-black shadow-[3px_3px_0px_#000] px-2.5 py-1 flex items-center gap-1.5">
        <span className="w-2.5 h-2.5 rounded-full bg-[#22c55e] border border-black animate-pulse" />
        <span className="font-display text-[11px] font-bold uppercase tracking-[0.04em] text-black">
          {onlineCount} ONLINE
        </span>
      </div>

      {/* Desktop Tilted Fuzzed Radar Privacy Badge */}
      <div className="hidden lg:block pointer-events-none absolute top-[18%] left-[310px] xl:left-[325px] z-10 -rotate-2">
        <div className="bg-[#FFFDF5] border-[3px] border-black shadow-[4px_4px_0px_#000] px-3 py-1.5 leading-tight">
          <div className="font-display text-[12px] font-bold uppercase tracking-[0.05em] text-black">
            FUZZED RADAR ZONE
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
          aria-label="Recenter on city"
          title="Recenter Radar"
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
      {isLiveMode && fighters.length === 0 && (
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
              ? "LIVE RADAR ACTIVE — WAITING FOR OPPONENTS"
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
