import { useCallback, useEffect, useRef, useState } from "react";
import {
  CheckSquare,
  Glasses,
  Loader2,
  MapPin,
  Navigation,
  Radio,
  ShieldCheck,
  Square,
  Timer,
  Video,
  VideoOff,
  XCircle,
} from "lucide-react";
import type {
  CityStatus,
  Coordinates,
  DispatchOffer,
  DossierFighter,
  MatchChecklist,
  MatchOutcome,
  MatchSummary,
  PublicFighterCard,
  WatcherSettings,
} from "../types";
import { resolveAvatarUrl } from "../data/avatars";
import { sparApi } from "../lib/api";
import { MatchLiveStream } from "./MatchLiveStream";
import {
  cmToFeetInches,
  formatCityDisplay,
  getRankTier,
  kgToLbs,
  watcherTierLabel,
} from "../utils/formatters";

interface WatcherDashboardProps {
  authToken: string | null;
  currentUser: PublicFighterCard;
  cityStatus: CityStatus;
  watcherOnline: boolean;
  socketConnected: boolean;
  geoStatus: string;
  userCoords: Coordinates;
  watcherSettings?: WatcherSettings | null;
  dispatchOffer: DispatchOffer | null;
  claimedMatch: MatchSummary | null;
  onToggleWatcher: () => void;
  onPingWatcher: () => void;
  onAcceptOffer: (matchId: string) => void;
  onDeclineOffer: (matchId: string) => void;
  onSetLocation: (matchId: string, lat: number, lng: number, label: string) => void;
  onStartMatch: (matchId: string, checklist: MatchChecklist) => void;
  onStreamStart: (matchId: string) => void;
  onStreamStop: (matchId: string) => void;
  onSubmitResult: (matchId: string, outcome: MatchOutcome) => void;
}

function DossierCard({
  fighter,
  cornerLabel,
  accent,
}: {
  fighter: DossierFighter;
  cornerLabel: string;
  accent: string;
}) {
  const rankTier = getRankTier(fighter.rank);
  const faceSrc =
    fighter.verifiedFaceUrl?.trim() ||
    resolveAvatarUrl(fighter.avatarUrl, fighter.callSign);

  return (
    <div className="bg-white border-[3px] border-black shadow-[4px_4px_0px_#000] p-3.5 flex gap-3.5 items-start">
      <div className="relative shrink-0">
        <div
          aria-hidden="true"
          className={`absolute inset-0 ${accent} border-2 border-black translate-x-1 translate-y-1`}
        />
        <img
          src={faceSrc}
          alt={fighter.realName || fighter.callSign}
          className="relative z-10 w-[86px] h-[104px] object-cover border-[2.5px] border-black bg-[#12132A]"
        />
      </div>

      <div className="min-w-0 flex-1 leading-tight">
        <div className="flex items-center justify-between gap-2 mb-1">
          <span
            className={`font-display text-[10px] font-bold uppercase ${accent} border-2 border-black px-1.5 py-0.5`}
          >
            {cornerLabel}
          </span>
          <span
            className={`font-display text-[10px] font-bold uppercase border-2 border-black px-1.5 py-0.5 ${rankTier.badgeBg} ${rankTier.badgeText}`}
          >
            {rankTier.label}
          </span>
        </div>

        <div className="font-display text-[20px] font-bold uppercase text-black truncate">
          {fighter.callSign}
        </div>
        <div className="font-display text-[12px] font-bold uppercase text-[#FF3366] truncate">
          REAL: {fighter.realName}
        </div>
        <div className="font-display text-[11px] font-bold uppercase text-black/80 mt-1.5">
          HT: {cmToFeetInches(fighter.heightCm)} ({fighter.heightCm} cm) • WT:{" "}
          {kgToLbs(fighter.weightKg)} lbs ({fighter.weightKg} kg)
        </div>
        <div className="font-display text-[11px] font-bold uppercase text-black/80 mt-0.5 truncate">
          {fighter.fightingStyle} • {fighter.wins}W-{fighter.losses}L
        </div>
      </div>
    </div>
  );
}

export function WatcherDashboard({
  authToken,
  currentUser,
  cityStatus,
  watcherOnline,
  socketConnected,
  geoStatus,
  userCoords,
  watcherSettings = null,
  dispatchOffer,
  claimedMatch,
  onToggleWatcher,
  onPingWatcher,
  onAcceptOffer,
  onDeclineOffer,
  onSetLocation,
  onStartMatch,
  onStreamStart,
  onStreamStop,
  onSubmitResult,
}: WatcherDashboardProps) {
  const [pinLabel, setPinLabel] = useState("NEUTRAL COURT");
  const [pinLat, setPinLat] = useState(String(userCoords.lat.toFixed(5)));
  const [pinLng, setPinLng] = useState(String(userCoords.lng.toFixed(5)));
  const [checklist, setChecklist] = useState<MatchChecklist>({
    fightersGenuine: false,
    identityVerified: false,
    noWeapons: false,
    soloConfirmed: false,
  });
  const [secondsLeft, setSecondsLeft] = useState(25);

  const [streamCreds, setStreamCreds] = useState<{
    matchId: string;
    token: string;
    wsUrl: string;
  } | null>(null);
  const [startingStream, setStartingStream] = useState(false);
  const [streamError, setStreamError] = useState<string | null>(null);

  const claimedMatchId = claimedMatch?.matchId ?? null;
  const claimedMatchStatus = claimedMatch?.status ?? null;
  const isStreaming = Boolean(claimedMatch?.stream?.isLive);

  const isLiveRef = useRef(false);
  isLiveRef.current = Boolean(streamCreds) || isStreaming;

  const currentMatchIdRef = useRef<string | null>(null);
  currentMatchIdRef.current = claimedMatchId;

  const pendingStreamMatchIdRef = useRef<string | null>(null);
  const pendingTimerRef = useRef<number | null>(null);

  const clearPendingStream = useCallback(() => {
    pendingStreamMatchIdRef.current = null;
    if (pendingTimerRef.current !== null) {
      window.clearTimeout(pendingTimerRef.current);
      pendingTimerRef.current = null;
    }
  }, []);

  const requestStreamToken = useCallback(
    async (matchId: string) => {
      if (!authToken) return;
      setStreamError(null);
      setStartingStream(true);
      try {
        const creds = await sparApi.getStreamToken(authToken, matchId);
        if (currentMatchIdRef.current !== matchId) return;
        setStreamCreds({
          matchId,
          token: creds.token,
          wsUrl: creds.wsUrl,
        });
      } catch (err) {
        if (currentMatchIdRef.current !== matchId) return;
        setStreamError(
          err instanceof Error ? err.message : "Could not start live stream"
        );
      } finally {
        if (currentMatchIdRef.current === matchId) {
          setStartingStream(false);
        }
      }
    },
    [authToken]
  );

  // Sync pin defaults whenever GPS updates (only before pin is locked)
  useEffect(() => {
    if (!claimedMatch || claimedMatch.status === "SEARCHING_WATCHER") {
      setPinLat(String(userCoords.lat.toFixed(5)));
      setPinLng(String(userCoords.lng.toFixed(5)));
    }
  }, [userCoords.lat, userCoords.lng, claimedMatch]);

  // Reset checklist when a fresh match is claimed
  useEffect(() => {
    setChecklist({
      fightersGenuine: false,
      identityVerified: false,
      noWeapons: false,
      soloConfirmed: false,
    });
  }, [claimedMatchId]);

  // Clear local LiveKit session when match ends, cancels, or changes
  useEffect(() => {
    if (!claimedMatchId || claimedMatchStatus !== "LIVE") {
      clearPendingStream();
      isLiveRef.current = false;
      setStreamCreds(null);
      setStreamError(null);
      setStartingStream(false);
      return;
    }
    if (
      pendingStreamMatchIdRef.current &&
      pendingStreamMatchIdRef.current !== claimedMatchId
    ) {
      clearPendingStream();
      setStartingStream(false);
    }
    setStreamCreds((curr) =>
      curr && curr.matchId !== claimedMatchId ? null : curr
    );
  }, [claimedMatchId, claimedMatchStatus, clearPendingStream]);

  // Fetch the LiveKit token only AFTER the backend marks the stream live
  useEffect(() => {
    if (!claimedMatchId || !isStreaming) return;
    if (pendingStreamMatchIdRef.current !== claimedMatchId) return;

    clearPendingStream();
    void requestStreamToken(claimedMatchId);
  }, [claimedMatchId, isStreaming, clearPendingStream, requestStreamToken]);

  // Clean up any pending timer on unmount
  useEffect(() => {
    return () => {
      if (pendingTimerRef.current !== null) {
        window.clearTimeout(pendingTimerRef.current);
      }
    };
  }, []);

  // Live 25-second dispatch offer countdown timer
  useEffect(() => {
    if (!dispatchOffer) return;

    const updateTimer = () => {
      const remaining = Math.max(
        0,
        Math.ceil((dispatchOffer.expiresAt - Date.now()) / 1000)
      );
      setSecondsLeft(remaining);
    };
    updateTimer();
    const id = window.setInterval(updateTimer, 250);
    return () => window.clearInterval(id);
  }, [dispatchOffer]);

  const handleGoLive = async () => {
    if (!claimedMatch || startingStream) return;
    if (!authToken) {
      onStreamStart(claimedMatch.matchId);
      return;
    }

    // Already live on backend (e.g. reconnecting camera) -> fetch token right away
    if (isStreaming) {
      await requestStreamToken(claimedMatch.matchId);
      return;
    }

    // Tell backend to flip stream.isLive = true FIRST; useEffect fetches the token once it confirms
    setStreamError(null);
    setStartingStream(true);
    pendingStreamMatchIdRef.current = claimedMatch.matchId;
    onStreamStart(claimedMatch.matchId);

    if (pendingTimerRef.current !== null) {
      window.clearTimeout(pendingTimerRef.current);
    }
    pendingTimerRef.current = window.setTimeout(() => {
      if (pendingStreamMatchIdRef.current === claimedMatch.matchId) {
        clearPendingStream();
        setStartingStream(false);
        setStreamError(
          "Stream did not go live in time. Check your socket connection and try again."
        );
      }
    }, 8000);
  };

  const handleEndStream = () => {
    clearPendingStream();
    setStartingStream(false);
    const matchId = streamCreds?.matchId ?? claimedMatch?.matchId;
    const shouldStop = isLiveRef.current;
    isLiveRef.current = false;
    setStreamCreds(null);
    setStreamError(null);
    if (shouldStop && matchId) {
      onStreamStop(matchId);
    }
  };

  const allFourChecked =
    checklist.fightersGenuine &&
    checklist.identityVerified &&
    checklist.noWeapons &&
    checklist.soloConfirmed;

  return (
    <div className="w-full h-full overflow-y-auto spar-scroll p-4 pb-24 lg:p-6 lg:pb-8">
      <div className="max-w-5xl mx-auto flex flex-col gap-5">
        {/* Top Command Header */}
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="inline-block bg-[#00F0FF] text-black border-[3px] border-black shadow-[3px_3px_0px_#000] px-2.5 py-0.5 font-display text-[11px] font-bold uppercase tracking-[0.06em] -rotate-1 mb-1">
              DEDICATED WATCHER // {watcherTierLabel(currentUser.watcherTier)}
            </div>
            <h1 className="font-display text-[30px] lg:text-[38px] font-bold uppercase text-[#FFFDF5] [text-shadow:3px_3px_0px_#000] leading-none">
              WATCHER DISPATCH HQ
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onPingWatcher}
              disabled={!watcherOnline || !socketConnected}
              className="comic-btn cursor-pointer disabled:opacity-50 bg-[#00F0FF] px-3.5 py-2 font-display text-[12px] font-bold uppercase flex items-center gap-1.5"
            >
              <Navigation className="w-4 h-4" strokeWidth={2.5} />
              PING GPS
            </button>

            <button
              type="button"
              onClick={onToggleWatcher}
              className={[
                "comic-btn cursor-pointer px-4 py-2 font-display text-[13px] font-bold uppercase flex items-center gap-2",
                watcherOnline ? "bg-[#4ADE80]" : "bg-[#FFE600]",
              ].join(" ")}
            >
              <Glasses className="w-4 h-4" strokeWidth={2.6} />
              {watcherOnline ? "DUTY: ONLINE" : "GO ON WATCHER DUTY"}
            </button>
          </div>
        </div>

        {/* Status Tiles */}
        <div className="grid gap-3.5 sm:grid-cols-3">
          <div className="bg-[#FFE600] border-[3px] border-black shadow-[4px_4px_0px_#000] p-4">
            <div className="font-display text-[10px] font-bold uppercase">
              DISPATCH STATUS
            </div>
            <div className="font-display text-[22px] font-bold uppercase mt-1 flex items-center gap-2">
              <span
                className={[
                  "w-3 h-3 rounded-full border-2 border-black",
                  watcherOnline && socketConnected
                    ? "bg-[#16a34a] animate-pulse"
                    : "bg-[#FF3366]",
                ].join(" ")}
              />
              {watcherOnline ? "READY FOR OFFER" : "OFF DUTY"}
            </div>
          </div>

          <div className="bg-[#00F0FF] border-[3px] border-black shadow-[4px_4px_0px_#000] p-4">
            <div className="font-display text-[10px] font-bold uppercase">
              CITY // {formatCityDisplay(cityStatus.city || currentUser.city)}
            </div>
            <div className="font-display text-[22px] font-bold uppercase mt-1">
              {cityStatus.liveSpars} LIVE • {cityStatus.watchersDispatched} WATCHING
            </div>
          </div>

          <div className="bg-[#FF3366] text-white border-[3px] border-black shadow-[4px_4px_0px_#000] p-4">
            <div className="font-display text-[10px] font-bold uppercase">
              GPS TELEMETRY ({geoStatus})
            </div>
            <div className="font-display text-[15px] font-bold uppercase mt-1.5">
              {userCoords.lat.toFixed(4)}, {userCoords.lng.toFixed(4)}
            </div>
          </div>
        </div>

        {/* Verified Watcher-Only Settings Strip */}
        {watcherSettings && (
          <div className="bg-[#181A38] text-[#FFFDF5] border-[3px] border-black shadow-[4px_4px_0px_#000] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 font-display text-[11px] font-bold uppercase">
            <span className="text-[#00F0FF]">
              ✓ WATCHER ACCESS VERIFIED ({watcherSettings.role})
            </span>
            <span className="text-[#FFE600]">
              {watcherSettings.offerTimeoutSeconds}S OFFER WINDOW •{" "}
              {watcherSettings.requiredChecklistItems}-ITEM CHECKLIST • STREAM{" "}
              {watcherSettings.canStream ? "UNLOCKED" : "LOCKED"}
            </span>
          </div>
        )}

        {/* Waiting state when no active bout */}
        {!claimedMatch && (
          <section className="comic-panel-lg p-7 text-center comic-halftone-subtle flex flex-col items-center gap-2">
            <Radio
              className={[
                "w-10 h-10",
                watcherOnline && socketConnected
                  ? "text-[#16a34a] animate-pulse"
                  : "text-black/50",
              ].join(" ")}
              strokeWidth={2.5}
            />
            <h2 className="font-display text-[22px] font-bold uppercase">
              {watcherOnline
                ? "LISTENING FOR PROXIMITY DISPATCH"
                : "TOGGLE DUTY ONLINE TO RECEIVE OFFERS"}
            </h2>
            <p className="font-sans text-sm text-black/75 max-w-lg">
              Matches are auto-dispatched Rapido-style strictly to the closest online Watcher
              to the fighters&apos; midpoint. You have <strong>25 seconds</strong> to accept
              before it rolls over to the next closest Watcher.
            </p>
          </section>
        )}

        {/* Active Match Dossier + Neutral Pin + 4-Item Verification + Watcher-Only Stream */}
        {claimedMatch && (
          <div className="flex flex-col gap-5">
            {/* Dossier Header */}
            <section className="comic-panel-lg p-4 lg:p-5 flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b-[3px] border-black pb-2.5">
                <div>
                  <div className="font-display text-[10px] font-bold uppercase text-[#FF3366]">
                    ASSIGNED MATCH DOSSIER • PRIVATE
                  </div>
                  <h2 className="font-display text-[24px] font-bold uppercase leading-none">
                    BOUT #{claimedMatch.matchId.slice(-6).toUpperCase()}
                  </h2>
                </div>
                <div className="flex items-center gap-2">
                  {isStreaming && (
                    <span className="bg-[#FF3366] text-white border-2 border-black px-2.5 py-1 font-display text-[11px] font-bold uppercase flex items-center gap-1.5 animate-pulse">
                      <span className="w-2 h-2 rounded-full bg-white" />
                      LIVE ON SPAR
                    </span>
                  )}
                  <span className="bg-[#FFE600] border-2 border-black px-2.5 py-1 font-display text-[12px] font-bold uppercase">
                    {claimedMatch.status.replace(/_/g, " ")}
                  </span>
                </div>
              </div>

              {claimedMatch.dossier ? (
                <div className="grid gap-4 md:grid-cols-2">
                  <DossierCard
                    fighter={claimedMatch.dossier.fighterA}
                    cornerLabel="FIGHTER A"
                    accent="bg-[#FFE600]"
                  />
                  <DossierCard
                    fighter={claimedMatch.dossier.fighterB}
                    cornerLabel="FIGHTER B"
                    accent="bg-[#00F0FF]"
                  />
                </div>
              ) : (
                <div className="bg-white border-2 border-black p-4 font-display text-[13px] font-bold uppercase">
                  DOSSIER LOADING…
                </div>
              )}
            </section>

            {/* Step 1: Neutral Location Pin Dropper */}
            <section className="comic-panel-lg p-4 lg:p-5 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2 border-b-[2.5px] border-black pb-2">
                <h3 className="font-display text-[17px] font-bold uppercase flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-[#FF3366]" strokeWidth={2.6} />
                  1. NEUTRAL LOCATION PIN
                </h3>
                {claimedMatch.locationPin && (
                  <span className="bg-[#4ADE80] border-2 border-black px-2 py-0.5 font-display text-[10px] font-bold uppercase">
                    LOCKED: {claimedMatch.locationPin.label ?? "PIN SET"}
                  </span>
                )}
              </div>

              <div className="grid gap-2.5 sm:grid-cols-4">
                <input
                  type="text"
                  value={pinLabel}
                  onChange={(e) => setPinLabel(e.target.value)}
                  disabled={claimedMatch.status !== "SEARCHING_WATCHER"}
                  placeholder="SPOT LABEL"
                  className="sm:col-span-2 bg-white border-[2.5px] border-black px-3 py-2 font-display text-[13px] font-bold uppercase disabled:opacity-60"
                />
                <input
                  type="number"
                  step="any"
                  value={pinLat}
                  onChange={(e) => setPinLat(e.target.value)}
                  disabled={claimedMatch.status !== "SEARCHING_WATCHER"}
                  aria-label="Latitude"
                  className="bg-white border-[2.5px] border-black px-2.5 py-2 font-display text-[12px] font-bold disabled:opacity-60"
                />
                <input
                  type="number"
                  step="any"
                  value={pinLng}
                  onChange={(e) => setPinLng(e.target.value)}
                  disabled={claimedMatch.status !== "SEARCHING_WATCHER"}
                  aria-label="Longitude"
                  className="bg-white border-[2.5px] border-black px-2.5 py-2 font-display text-[12px] font-bold disabled:opacity-60"
                />
              </div>

              {claimedMatch.status === "SEARCHING_WATCHER" && (
                <button
                  type="button"
                  onClick={() =>
                    onSetLocation(
                      claimedMatch.matchId,
                      Number(pinLat) || userCoords.lat,
                      Number(pinLng) || userCoords.lng,
                      pinLabel.trim() || "NEUTRAL PIN"
                    )
                  }
                  className="comic-btn cursor-pointer bg-[#00F0FF] py-2.5 font-display text-[14px] font-bold uppercase flex items-center justify-center gap-2"
                >
                  <MapPin className="w-4 h-4" strokeWidth={2.6} />
                  DROP &amp; LOCK MEETUP LOCATION
                </button>
              )}
            </section>

            {/* Step 2: Mandatory 4-Item Genuine Fighter Verification Checklist */}
            <section className="comic-panel-lg p-4 lg:p-5 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2 border-b-[2.5px] border-black pb-2">
                <h3 className="font-display text-[17px] font-bold uppercase flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-[#FF3366]" strokeWidth={2.6} />
                  2. GENUINE FIGHTER VERIFICATION (4/4)
                </h3>
                <span
                  className={[
                    "font-display text-[10px] font-bold uppercase border-2 border-black px-2 py-0.5",
                    allFourChecked ? "bg-[#4ADE80]" : "bg-[#FFE600]",
                  ].join(" ")}
                >
                  {allFourChecked ? "READY TO START" : "ALL 4 REQUIRED"}
                </span>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-2">
                {(
                  [
                    ["fightersGenuine", "FIGHTERS ARE GENUINE (NO IMPOSTORS)"],
                    ["identityVerified", "IDENTITY & FACE VERIFIED"],
                    ["noWeapons", "NO WEAPONS / SAFE GEAR"],
                    ["soloConfirmed", "SOLO 1V1 CONFIRMED"],
                  ] as const
                ).map(([key, label]) => {
                  const checked = checklist[key];
                  return (
                    <button
                      key={key}
                      type="button"
                      disabled={claimedMatch.status !== "LOCKED"}
                      onClick={() =>
                        setChecklist((c) => ({ ...c, [key]: !c[key] }))
                      }
                      className={[
                        "cursor-pointer disabled:opacity-65 disabled:cursor-not-allowed border-[2.5px] border-black shadow-[3px_3px_0px_#000] px-3 py-2.5 flex items-center gap-2.5 text-left font-display text-[12px] font-bold uppercase",
                        checked ? "bg-[#4ADE80]/35" : "bg-white hover:bg-[#fff6bf]",
                      ].join(" ")}
                    >
                      {checked ? (
                        <CheckSquare className="w-5 h-5 shrink-0" strokeWidth={2.6} />
                      ) : (
                        <Square className="w-5 h-5 shrink-0" strokeWidth={2.6} />
                      )}
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                disabled={claimedMatch.status !== "LOCKED" || !allFourChecked}
                onClick={() => onStartMatch(claimedMatch.matchId, checklist)}
                className="comic-btn cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed bg-[#FFE600] hover:bg-[#4ADE80] py-2.5 font-display text-[15px] font-bold uppercase"
              >
                {claimedMatch.status === "LIVE"
                  ? "MATCH IS CURRENTLY LIVE"
                  : "START MATCH"}
              </button>
            </section>

            {/* Step 3: Watcher-Only Stream Controls + Submit Result */}
            <section className="comic-panel-lg p-4 lg:p-5 flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b-[2.5px] border-black pb-2">
                <h3 className="font-display text-[17px] font-bold uppercase flex items-center gap-2">
                  <Video className="w-5 h-5 text-[#FF3366]" strokeWidth={2.6} />
                  3. WATCHER-ONLY LIVE STREAM &amp; RESULT
                </h3>
                {isStreaming || streamCreds ? (
                  <span className="bg-[#FF3366] text-white border-2 border-black px-2 py-0.5 font-display text-[10px] font-bold uppercase animate-pulse">
                    ● BROADCASTING LIVE
                  </span>
                ) : (
                  <span className="bg-[#E2E8F0] border-2 border-black px-2 py-0.5 font-display text-[10px] font-bold uppercase">
                    STREAM OFF
                  </span>
                )}
              </div>

              {streamCreds && (
                <MatchLiveStream
                  wsUrl={streamCreds.wsUrl}
                  token={streamCreds.token}
                  mode="broadcast"
                  onLeave={handleEndStream}
                />
              )}

              {streamError && (
                <div className="bg-[#FF3366]/15 border-2 border-[#FF3366] px-3 py-2 font-display text-[12px] font-bold uppercase text-[#991b1b]">
                  {streamError}
                </div>
              )}

              <div className="flex flex-wrap gap-3">
                {!streamCreds && (
                  <button
                    type="button"
                    disabled={claimedMatch.status !== "LIVE" || startingStream}
                    onClick={handleGoLive}
                    className="comic-btn cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed flex-1 min-w-[200px] bg-[#FF3366] text-white py-2.5 px-4 font-display text-[14px] font-bold uppercase flex items-center justify-center gap-2"
                  >
                    {startingStream ? (
                      <Loader2 className="w-4 h-4 animate-spin" strokeWidth={2.6} />
                    ) : (
                      <Video className="w-4 h-4" strokeWidth={2.6} />
                    )}
                    {startingStream
                      ? "CONNECTING CAMERA…"
                      : isStreaming
                        ? "RECONNECT CAMERA"
                        : "GO LIVE ON SPAR"}
                  </button>
                )}

                {(isStreaming || streamCreds) && (
                  <button
                    type="button"
                    onClick={handleEndStream}
                    className="comic-btn cursor-pointer flex-1 min-w-[200px] bg-[#18181B] text-[#FFE600] py-2.5 px-4 font-display text-[14px] font-bold uppercase flex items-center justify-center gap-2"
                  >
                    <VideoOff className="w-4 h-4" strokeWidth={2.6} />
                    END STREAM
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
                {(
                  [
                    ["FIGHTER_A_WIN", "FIGHTER A WIN", "bg-[#FFE600]"],
                    ["FIGHTER_B_WIN", "FIGHTER B WIN", "bg-[#00F0FF]"],
                    ["DRAW", "DRAW", "bg-[#FFFDF5]"],
                    ["NO_CONTEST", "NO CONTEST", "bg-[#E2E8F0]"],
                  ] as const
                ).map(([outcome, text, bg]) => (
                  <button
                    key={outcome}
                    type="button"
                    disabled={claimedMatch.status !== "LIVE"}
                    onClick={() => {
                      clearPendingStream();
                      isLiveRef.current = false;
                      setStreamCreds(null);
                      setStartingStream(false);
                      onSubmitResult(claimedMatch.matchId, outcome);
                    }}
                    className={[
                      "comic-btn cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed py-2 px-2 font-display text-[12px] font-bold uppercase",
                      bg,
                    ].join(" ")}
                  >
                    {text}
                  </button>
                ))}
              </div>
            </section>
          </div>
        )}
      </div>

      {/* Incoming Rapido-Style Dispatch Offer Modal (25s Countdown) */}
      {dispatchOffer && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-[#12132A]/80 backdrop-blur-[2px] flex items-center justify-center p-4"
        >
          <div className="relative w-full max-w-[430px]">
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-[#FFE600] border-[3px] border-black shadow-[6px_6px_0px_#000] translate-x-2 translate-y-2 rotate-[1.5deg]"
            />
            <div className="relative z-10 comic-halftone border-[3px] border-black shadow-[6px_6px_0px_#000] p-5 flex flex-col gap-4">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-block -rotate-1 bg-[#FF3366] text-[#FFE600] border-[3px] border-black shadow-[3px_3px_0px_#000] px-3 py-1 font-display text-[13px] font-bold uppercase">
                  ⚡ DISPATCH OFFER #{dispatchOffer.queuePosition}
                </span>
                <span className="bg-[#FFE600] border-[2.5px] border-black px-2.5 py-1 font-display text-[15px] font-bold flex items-center gap-1">
                  <Timer className="w-4 h-4" strokeWidth={2.8} />
                  {secondsLeft}S
                </span>
              </div>

              {/* Countdown progress bar */}
              <div className="w-full h-3 bg-white border-2 border-black overflow-hidden">
                <div
                  className={[
                    "h-full transition-all duration-200",
                    secondsLeft <= 7 ? "bg-[#FF3366]" : "bg-[#4ADE80]",
                  ].join(" ")}
                  style={{
                    width: `${Math.min(
                      100,
                      (secondsLeft / dispatchOffer.timeoutSeconds) * 100
                    )}%`,
                  }}
                />
              </div>

              <div className="bg-white border-[2.5px] border-black shadow-[3px_3px_0px_#000] p-3.5 font-display uppercase">
                <div className="text-[11px] font-bold text-black/70">
                  {formatCityDisplay(dispatchOffer.city)} • MATCH{" "}
                  {dispatchOffer.matchId.slice(-6).toUpperCase()}
                </div>
                <div className="text-[28px] font-bold text-black leading-tight mt-0.5">
                  {dispatchOffer.distanceKm.toFixed(2)} KM AWAY
                </div>
                <div className="text-[11px] font-bold text-black/75 mt-1">
                  MIDPOINT: {dispatchOffer.midpoint.lat.toFixed(4)},{" "}
                  {dispatchOffer.midpoint.lng.toFixed(4)}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => onDeclineOffer(dispatchOffer.matchId)}
                  className="comic-btn cursor-pointer bg-[#FFFDF5] hover:bg-[#FF3366] hover:text-white py-2.5 font-display text-[14px] font-bold uppercase flex items-center justify-center gap-1.5"
                >
                  <XCircle className="w-4 h-4" strokeWidth={2.6} />
                  DECLINE
                </button>
                <button
                  type="button"
                  onClick={() => onAcceptOffer(dispatchOffer.matchId)}
                  className="comic-btn cursor-pointer bg-[#4ADE80] hover:bg-[#22c55e] py-2.5 font-display text-[14px] font-bold uppercase"
                >
                  ACCEPT DISPATCH
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}