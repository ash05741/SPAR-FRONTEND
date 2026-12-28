import { useEffect, useState, type FormEvent } from "react";
import {
  Check,
  CheckSquare,
  Clock,
  Glasses,
  Loader2,
  LogOut,
  MapPin,
  Pencil,
  Radio,
  Search,
  ShieldCheck,
  Square,
  Swords,
  Trophy,
  Wifi,
  WifiOff,
  X,
  XCircle,
  Zap,
} from "lucide-react";
import type {
  CityStatus,
  ConnectionMode,
  Coordinates,
  LeaderboardEntry,
  MatchChecklist,
  MatchOutcome,
  MatchStatus,
  MatchSummary,
  PublicFighterCard,
  WatcherAvailableMatch,
} from "../types";
import {
  cmToFeetInches,
  formatCityDisplay,
  formatNumber,
  getRankTier,
  getWeightClass,
  getWinRate,
  kgToLbs,
  watcherTierLabel,
} from "../utils/formatters";
import { API_BASE_URL } from "../lib/api";

const STATUS_BADGE: Record<MatchStatus, { label: string; bg: string; text: string }> = {
  CHALLENGED: { label: "CHALLENGED", bg: "bg-[#FFE600]", text: "text-black" },
  AGREED: { label: "FACE REVEAL", bg: "bg-[#00F0FF]", text: "text-black" },
  SEARCHING_WATCHER: { label: "FINDING WATCHER", bg: "bg-[#FB923C]", text: "text-black" },
  LOCKED: { label: "LOCKED PIN", bg: "bg-[#FF3366]", text: "text-white" },
  LIVE: { label: "LIVE NOW", bg: "bg-[#4ADE80]", text: "text-black" },
  COMPLETED: { label: "COMPLETED", bg: "bg-[#E2E8F0]", text: "text-black" },
  CANCELLED: { label: "CANCELLED", bg: "bg-[#18181B]", text: "text-white" },
};

/* ==================== MATCHES VIEW ==================== */
export function MatchesView({
  matches,
  onCancelMatch,
  onAcceptMatch,
  onConfirmMatch,
  onOpenMatchModal,
}: {
  matches: MatchSummary[];
  onCancelMatch: (matchId: string) => void;
  onAcceptMatch: (matchId: string) => void;
  onConfirmMatch: (matchId: string) => void;
  onOpenMatchModal: (matchId: string) => void;
}) {
  return (
    <div className="w-full h-full overflow-y-auto spar-scroll p-4 pb-24 lg:p-6 lg:pb-8">
      <div className="max-w-5xl mx-auto flex flex-col gap-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="inline-block bg-[#FF3366] text-[#FFE600] border-[3px] border-black shadow-[3px_3px_0px_#000] px-2.5 py-0.5 font-display text-[11px] font-bold uppercase tracking-[0.06em] -rotate-1 mb-1">
              ACTIVE BOUT PIPELINE
            </div>
            <h1 className="font-display text-[30px] lg:text-[36px] font-bold uppercase text-[#FFFDF5] [text-shadow:3px_3px_0px_#000] leading-none">
              MATCHES &amp; CHALLENGES
            </h1>
          </div>
          <div className="comic-panel px-3 py-1.5 font-display text-[12px] font-bold uppercase">
            {matches.length} ACTIVE {matches.length === 1 ? "MATCH" : "MATCHES"}
          </div>
        </div>

        {/* Lifecycle legend matching backend Match model */}
        <div className="comic-panel p-3 flex flex-wrap items-center gap-2 text-[10px] font-display font-bold uppercase">
          <span className="text-black/70 mr-1">FLOW:</span>
          {["CHALLENGED", "AGREED", "SEARCHING_WATCHER", "LOCKED", "LIVE", "COMPLETED"].map(
            (step, idx, arr) => (
              <span key={step} className="inline-flex items-center gap-2">
                <span className="bg-[#FFE600] border-2 border-black px-2 py-0.5">
                  {step.replace("_", " ")}
                </span>
                {idx < arr.length - 1 && <span className="text-black/60">→</span>}
              </span>
            )
          )}
        </div>

        {matches.length === 0 ? (
          <div className="comic-panel-lg p-8 text-center">
            <Swords className="w-10 h-10 mx-auto mb-2 text-black" strokeWidth={2.5} />
            <div className="font-display text-[20px] font-bold uppercase">
              NO ACTIVE CHALLENGES
            </div>
            <p className="font-sans text-sm text-black/75 mt-1">
              Select a fighter pin on the City Radar to send your next challenge.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {matches.map((match) => {
              const badge = STATUS_BADGE[match.status];
              const canCancel = !["LIVE", "COMPLETED", "CANCELLED"].includes(match.status);
              const canAccept = match.status === "CHALLENGED" && match.role === "FIGHTER_B";
              const canConfirm =
                match.status === "AGREED" && Boolean(match.revealedOpponent);
              return (
                <article
                  key={match.matchId}
                  className="comic-panel-lg p-4 flex flex-col gap-3 comic-halftone-subtle"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={match.opponent.avatarUrl}
                        alt={match.opponent.callSign}
                        className="w-14 h-16 object-cover border-[2.5px] border-black bg-[#12132A] shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="font-display text-[10px] font-bold uppercase text-black/70">
                          {match.role === "WATCHER" ? "WATCHING BOUT" : "OPPONENT"} •{" "}
                          {match.updatedAt}
                        </div>
                        <div className="font-display text-[22px] font-bold uppercase leading-tight truncate">
                          {match.opponent.callSign}
                        </div>
                        <div className="font-display text-[11px] font-bold uppercase text-black/80">
                          {match.opponent.fightingStyle} • {match.opponent.wins}W-
                          {match.opponent.losses}L
                        </div>
                      </div>
                    </div>

                    <span
                      className={[
                        "font-display text-[10px] font-bold uppercase border-2 border-black shadow-[2px_2px_0px_#000] px-2 py-1 shrink-0",
                        badge.bg,
                        badge.text,
                      ].join(" ")}
                    >
                      {badge.label}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 border-t-2 border-black/80 pt-2.5 text-[11px] font-display font-bold uppercase">
                    <div className="bg-white border-2 border-black px-2 py-1.5 flex items-center gap-1.5">
                      <Glasses className="w-4 h-4 shrink-0" strokeWidth={2.5} />
                      <span className="truncate">
                        {match.watcherCallSign ?? "PENDING WATCHER"}
                      </span>
                    </div>
                    <div className="bg-white border-2 border-black px-2 py-1.5 flex items-center gap-1.5">
                      <MapPin className="w-4 h-4 shrink-0 text-[#FF3366]" strokeWidth={2.5} />
                      <span className="truncate">
                        {match.locationPin?.label ?? "PIN NOT SET"}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <span className="font-display text-[10px] font-bold uppercase text-black/75">
                      ID: {match.matchId.slice(-6).toUpperCase()} •{" "}
                      {formatCityDisplay(match.city)}
                    </span>
                    <div className="flex items-center gap-2">
                      {canAccept && (
                        <button
                          type="button"
                          onClick={() => onAcceptMatch(match.matchId)}
                          className="comic-btn cursor-pointer bg-[#FFE600] text-black font-display text-[11px] font-bold uppercase px-3 py-1 flex items-center gap-1"
                        >
                          <Check className="w-3.5 h-3.5" strokeWidth={3} />
                          ACCEPT
                        </button>
                      )}
                      {canConfirm && (
                        <>
                          <button
                            type="button"
                            onClick={() => onOpenMatchModal(match.matchId)}
                            className="comic-btn cursor-pointer bg-[#00F0FF] text-black font-display text-[11px] font-bold uppercase px-2.5 py-1"
                          >
                            VIEW FACE
                          </button>
                          <button
                            type="button"
                            onClick={() => onConfirmMatch(match.matchId)}
                            className="comic-btn cursor-pointer bg-[#4ADE80] text-black font-display text-[11px] font-bold uppercase px-3 py-1 flex items-center gap-1"
                          >
                            <Check className="w-3.5 h-3.5" strokeWidth={3} />
                            CONFIRM
                          </button>
                        </>
                      )}
                      {canCancel && (
                        <button
                          type="button"
                          onClick={() => onCancelMatch(match.matchId)}
                          className="comic-btn cursor-pointer bg-[#FF3366] text-white font-display text-[11px] font-bold uppercase px-3 py-1 flex items-center gap-1"
                        >
                          <XCircle className="w-3.5 h-3.5" strokeWidth={2.5} />
                          CANCEL
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

/* ==================== LEADERBOARD VIEW ==================== */
export function LeaderboardView({
  city,
  entries,
  onSelectFighter,
}: {
  city: string;
  entries: LeaderboardEntry[];
  onSelectFighter: (userId: string) => void;
}) {
  const [query, setQuery] = useState("");
  const filtered = entries.filter(
    (e) =>
      e.callSign.toLowerCase().includes(query.toLowerCase()) ||
      e.fightingStyle.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="w-full h-full overflow-y-auto spar-scroll p-4 pb-24 lg:p-6 lg:pb-8">
      <div className="max-w-5xl mx-auto flex flex-col gap-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="inline-block bg-[#FFE600] text-black border-[3px] border-black shadow-[3px_3px_0px_#000] px-2.5 py-0.5 font-display text-[11px] font-bold uppercase tracking-[0.06em] -rotate-1 mb-1">
              TOP 50 // {formatCityDisplay(city)}
            </div>
            <h1 className="font-display text-[30px] lg:text-[36px] font-bold uppercase text-[#FFFDF5] [text-shadow:3px_3px_0px_#000] leading-none">
              CITY LEADERBOARD
            </h1>
          </div>

          <label className="relative flex items-center">
            <Search className="w-4 h-4 absolute left-3 text-black" strokeWidth={2.8} />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="FILTER CALL SIGN / STYLE..."
              className="bg-[#FFFDF5] border-[3px] border-black shadow-[3px_3px_0px_#000] pl-9 pr-3 py-2 font-display text-[12px] font-bold uppercase placeholder:text-black/45 focus:outline-none focus:bg-[#FFE600]/25 w-[240px]"
            />
          </label>
        </div>

        <div className="comic-panel-lg overflow-hidden">
          {filtered.length === 0 ? (
            <div className="p-8 text-center font-display text-[15px] font-bold uppercase text-black/70">
              NO FIGHTERS MATCH YOUR FILTER IN {formatCityDisplay(city)}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#FFE600] border-b-[3px] border-black font-display text-[11px] font-bold uppercase tracking-[0.05em]">
                    <th className="py-2.5 px-3">RANK</th>
                    <th className="py-2.5 px-3">FIGHTER</th>
                    <th className="py-2.5 px-3 hidden sm:table-cell">STYLE</th>
                    <th className="py-2.5 px-3">TIER</th>
                    <th className="py-2.5 px-3">RECORD</th>
                    <th className="py-2.5 px-3 hidden md:table-cell">XP</th>
                    <th className="py-2.5 px-3 text-right">ACTION</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((entry, index) => {
                    const tier = getRankTier(entry.rank);
                    return (
                      <tr
                        key={entry._id}
                        className="border-b-2 border-black/80 last:border-b-0 hover:bg-[#fff6bf] transition-colors"
                      >
                        <td className="py-2.5 px-3 font-display text-[18px] font-bold">
                          <span className="inline-flex items-center gap-1">
                            {index === 0 && <Trophy className="w-4 h-4 text-[#FF3366]" />}
                            #{index + 1}
                          </span>
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="flex items-center gap-2.5">
                            <img
                              src={entry.avatarUrl}
                              alt={entry.callSign}
                              className="w-9 h-10 object-cover border-2 border-black bg-[#12132A] shrink-0"
                            />
                            <div>
                              <div className="font-display text-[15px] font-bold uppercase leading-none">
                                {entry.callSign}
                              </div>
                              <div className="font-display text-[10px] font-bold text-black/70 mt-0.5">
                                {watcherTierLabel(entry.watcherTier)}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-2.5 px-3 hidden sm:table-cell font-display text-[12px] font-bold uppercase">
                          {entry.fightingStyle}
                        </td>
                        <td className="py-2.5 px-3">
                          <span
                            className={[
                              "inline-block font-display text-[10px] font-bold uppercase border-2 border-black px-2 py-0.5",
                              tier.badgeBg,
                              tier.badgeText,
                            ].join(" ")}
                          >
                            {tier.label}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 font-display text-[13px] font-bold uppercase whitespace-nowrap">
                          {entry.wins}W-{entry.losses}L ({getWinRate(entry.wins, entry.losses)}%)
                        </td>
                        <td className="py-2.5 px-3 hidden md:table-cell font-display text-[13px] font-bold">
                          {formatNumber(entry.xp)}
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <button
                            type="button"
                            onClick={() => onSelectFighter(entry._id)}
                            className="comic-btn cursor-pointer bg-[#00F0FF] font-display text-[10px] font-bold uppercase px-2.5 py-1 hover:bg-[#FFE600]"
                          >
                            LOCATE
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ==================== WATCHERS VIEW ==================== */
export function WatchersView({
  currentUser,
  cityStatus,
  watcherOnline,
  onToggleWatcher,
  watcherQueue,
  claimedMatch,
  userCoords,
  onClaimMatch,
  onSetLocation,
  onStartMatch,
  onSubmitResult,
}: {
  currentUser: PublicFighterCard;
  cityStatus: CityStatus;
  watcherOnline: boolean;
  onToggleWatcher: () => void;
  watcherQueue: WatcherAvailableMatch[];
  claimedMatch: MatchSummary | null;
  userCoords: Coordinates;
  onClaimMatch: (matchId: string) => void;
  onSetLocation: (matchId: string, lat: number, lng: number, label: string) => void;
  onStartMatch: (matchId: string, checklist: MatchChecklist) => void;
  onSubmitResult: (matchId: string, outcome: MatchOutcome) => void;
}) {
  const [label, setLabel] = useState("NEUTRAL COURT");
  const [checklist, setChecklist] = useState<MatchChecklist>({
    fightersGenuine: false,
    identityVerified: false,
    noWeapons: false,
    soloConfirmed: false,
  });

  const allChecked =
    checklist.fightersGenuine &&
    checklist.identityVerified &&
    checklist.noWeapons &&
    checklist.soloConfirmed;

  return (
    <div className="w-full h-full overflow-y-auto spar-scroll p-4 pb-24 lg:p-6 lg:pb-8">
      <div className="max-w-5xl mx-auto flex flex-col gap-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="inline-block bg-[#00F0FF] text-black border-[3px] border-black shadow-[3px_3px_0px_#000] px-2.5 py-0.5 font-display text-[11px] font-bold uppercase tracking-[0.06em] -rotate-1 mb-1">
              SAFETY PROTOCOL // +30 XP PER BOUT
            </div>
            <h1 className="font-display text-[30px] lg:text-[36px] font-bold uppercase text-[#FFFDF5] [text-shadow:3px_3px_0px_#000] leading-none">
              WATCHERS HUB
            </h1>
          </div>

          <button
            type="button"
            onClick={onToggleWatcher}
            className={[
              "comic-btn cursor-pointer px-4 py-2 font-display text-[13px] font-bold uppercase flex items-center gap-2",
              watcherOnline ? "bg-[#4ADE80]" : "bg-[#FFE600]",
            ].join(" ")}
          >
            <Glasses className="w-4 h-4" strokeWidth={2.6} />
            {watcherOnline ? "WATCHER MODE: ON" : "GO ON WATCHER DUTY"}
          </button>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <div className="bg-[#FFE600] border-[3px] border-black shadow-[4px_4px_0px_#000] p-4">
            <div className="font-display text-[11px] font-bold uppercase">YOUR TIER</div>
            <div className="font-display text-[22px] font-bold uppercase mt-1">
              {watcherTierLabel(currentUser.watcherTier)}
            </div>
          </div>
          <div className="bg-[#00F0FF] border-[3px] border-black shadow-[4px_4px_0px_#000] p-4">
            <div className="font-display text-[11px] font-bold uppercase">
              DISPATCHED IN {formatCityDisplay(cityStatus.city)}
            </div>
            <div className="font-display text-[28px] font-bold leading-none mt-1">
              {cityStatus.watchersDispatched}
            </div>
          </div>
          <div className="bg-[#FF3366] text-white border-[3px] border-black shadow-[4px_4px_0px_#000] p-4">
            <div className="font-display text-[11px] font-bold uppercase">TIER UNLOCKS</div>
            <div className="font-display text-[13px] font-bold uppercase mt-1 leading-snug">
              T1: 5 BOUTS • T2: 15 • T3: 30
              <br />
              CONDUCT SCORE ≥ 80
            </div>
          </div>
        </div>

        {/* Live Watcher Dispatch Queue */}
        {watcherQueue.length > 0 && !claimedMatch && (
          <section className="comic-panel-lg p-4 flex flex-col gap-3">
            <h2 className="font-display text-[16px] font-bold uppercase border-b-2 border-black pb-1.5 flex items-center gap-2">
              <Radio className="w-4 h-4 text-[#FF3366] animate-pulse" />
              AVAILABLE MATCHES TO WATCH
            </h2>
            {watcherQueue.map((item) => (
              <div
                key={item.matchId}
                className="bg-white border-2 border-black p-3 flex flex-wrap items-center justify-between gap-2"
              >
                <div className="font-display text-[13px] font-bold uppercase">
                  MATCH {item.matchId.slice(-6).toUpperCase()} • {formatCityDisplay(item.city)}{" "}
                  <span className="text-black/60">({item.receivedAt})</span>
                </div>
                <button
                  type="button"
                  onClick={() => onClaimMatch(item.matchId)}
                  className="comic-btn cursor-pointer bg-[#FFE600] px-3 py-1 font-display text-[12px] font-bold uppercase"
                >
                  CLAIM BOUT
                </button>
              </div>
            ))}
          </section>
        )}

        {/* Active Claimed Bout Controls */}
        {claimedMatch && (
          <section className="comic-panel-lg p-5 flex flex-col gap-3 bg-[#FFFDF5]">
            <div className="flex items-center justify-between gap-2 border-b-[2.5px] border-black pb-2">
              <h2 className="font-display text-[18px] font-bold uppercase">
                ASSIGNED BOUT // {claimedMatch.matchId.slice(-6).toUpperCase()}
              </h2>
              <span className="font-display text-[10px] font-bold uppercase bg-[#FF3366] text-white border-2 border-black px-2 py-0.5">
                {claimedMatch.status}
              </span>
            </div>

            {claimedMatch.status === "SEARCHING_WATCHER" && (
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  placeholder="NEUTRAL LOCATION LABEL"
                  className="flex-1 bg-white border-[2.5px] border-black px-3 py-2 font-display text-[13px] font-bold uppercase focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() =>
                    onSetLocation(
                      claimedMatch.matchId,
                      userCoords.lat,
                      userCoords.lng,
                      label.trim() || "NEUTRAL PIN"
                    )
                  }
                  className="comic-btn cursor-pointer bg-[#00F0FF] px-4 py-2 font-display text-[13px] font-bold uppercase flex items-center justify-center gap-1.5"
                >
                  <MapPin className="w-4 h-4" />
                  LOCK LOCATION PIN
                </button>
              </div>
            )}

            {claimedMatch.status === "LIVE" && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {(
                  [
                    ["FIGHTER_A_WIN", "FIGHTER A WIN"],
                    ["FIGHTER_B_WIN", "FIGHTER B WIN"],
                    ["DRAW", "DRAW"],
                    ["NO_CONTEST", "NO CONTEST"],
                  ] as const
                ).map(([outcome, text]) => (
                  <button
                    key={outcome}
                    type="button"
                    onClick={() => onSubmitResult(claimedMatch.matchId, outcome)}
                    className="comic-btn cursor-pointer bg-[#FFE600] hover:bg-[#4ADE80] py-2 font-display text-[12px] font-bold uppercase"
                  >
                    {text}
                  </button>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Mandatory 3-item safety checklist matching watcher.socket.ts */}
        <section className="comic-panel-lg p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2 border-b-[2.5px] border-black pb-2">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[#FF3366]" strokeWidth={2.6} />
              <h2 className="font-display text-[18px] font-bold uppercase">
                PRE-FIGHT SAFETY CHECKLIST
              </h2>
            </div>
            <span
              className={[
                "font-display text-[10px] font-bold uppercase border-2 border-black px-2 py-0.5",
                allChecked ? "bg-[#4ADE80]" : "bg-[#FFE600]",
              ].join(" ")}
            >
              {allChecked ? "READY TO START" : "3 CHECKS REQUIRED"}
            </span>
          </div>

          {(
            [
              ["fightersGenuine", "FIGHTERS ARE GENUINE (NO IMPOSTORS)"],
              ["identityVerified", "BOTH FIGHTERS IDENTITY VERIFIED"],
              ["noWeapons", "NO WEAPONS / SAFE GEAR CONFIRMED"],
              ["soloConfirmed", "SOLO 1V1 ARRIVAL CONFIRMED"],
            ] as const
          ).map(([key, text]) => {
            const checked = checklist[key];
            return (
              <button
                key={key}
                type="button"
                onClick={() => setChecklist((c) => ({ ...c, [key]: !c[key] }))}
                className={[
                  "cursor-pointer border-[2.5px] border-black shadow-[3px_3px_0px_#000] px-3.5 py-2.5 flex items-center gap-3 text-left font-display text-[13px] font-bold uppercase",
                  checked ? "bg-[#4ADE80]/30" : "bg-white hover:bg-[#fff6bf]",
                ].join(" ")}
              >
                {checked ? (
                  <CheckSquare className="w-5 h-5 shrink-0" strokeWidth={2.6} />
                ) : (
                  <Square className="w-5 h-5 shrink-0" strokeWidth={2.6} />
                )}
                {text}
              </button>
            );
          })}

          {claimedMatch && claimedMatch.status === "LOCKED" && (
            <button
              type="button"
              disabled={!allChecked}
              onClick={() => onStartMatch(claimedMatch.matchId, checklist)}
              className="comic-btn cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed bg-[#4ADE80] py-2.5 font-display text-[14px] font-bold uppercase"
            >
              START LIVE MATCH
            </button>
          )}

          <div className="font-display text-[11px] font-bold uppercase text-black/70 pt-1">
            EVENT: <code className="bg-black/10 px-1.5 py-0.5">watcher:start_match</code>
          </div>
        </section>
      </div>
    </div>
  );
}

/* ==================== HISTORY VIEW ==================== */
export function HistoryView({ history }: { history: MatchSummary[] }) {
  return (
    <div className="w-full h-full overflow-y-auto spar-scroll p-4 pb-24 lg:p-6 lg:pb-8">
      <div className="max-w-5xl mx-auto flex flex-col gap-5">
        <div>
          <div className="inline-block bg-[#FFE600] text-black border-[3px] border-black shadow-[3px_3px_0px_#000] px-2.5 py-0.5 font-display text-[11px] font-bold uppercase tracking-[0.06em] -rotate-1 mb-1">
            COMPLETED &amp; CANCELLED BOUTS
          </div>
          <h1 className="font-display text-[30px] lg:text-[36px] font-bold uppercase text-[#FFFDF5] [text-shadow:3px_3px_0px_#000] leading-none">
            FIGHT HISTORY
          </h1>
        </div>

        {history.length === 0 ? (
          <div className="comic-panel-lg p-8 text-center font-display text-[16px] font-bold uppercase text-black/75">
            NO COMPLETED BOUTS YET THIS SESSION
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {history.map((item) => {
              const isWin =
                (item.role === "FIGHTER_A" && item.outcome === "FIGHTER_A_WIN") ||
                (item.role === "FIGHTER_B" && item.outcome === "FIGHTER_B_WIN");
              const isLoss =
                (item.role === "FIGHTER_A" && item.outcome === "FIGHTER_B_WIN") ||
                (item.role === "FIGHTER_B" && item.outcome === "FIGHTER_A_WIN");

              let resultLabel = item.status === "CANCELLED" ? "CANCELLED" : "DRAW";
              let resultBg = "bg-[#E2E8F0] text-black";
              if (item.role === "WATCHER") {
                resultLabel = "WATCHED";
                resultBg = "bg-[#00F0FF] text-black";
              } else if (isWin) {
                resultLabel = "VICTORY";
                resultBg = "bg-[#4ADE80] text-black";
              } else if (isLoss) {
                resultLabel = "DEFEAT";
                resultBg = "bg-[#FF3366] text-white";
              }

              return (
                <article
                  key={item.matchId}
                  className="comic-panel p-3.5 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={item.opponent.avatarUrl}
                      alt={item.opponent.callSign}
                      className="w-12 h-14 object-cover border-2 border-black bg-[#12132A] shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="font-display text-[17px] font-bold uppercase leading-tight truncate">
                        {item.role === "WATCHER" ? "REF: " : "VS "}
                        {item.opponent.callSign}
                      </div>
                      <div className="font-display text-[11px] font-bold uppercase text-black/75 flex items-center gap-2 mt-0.5">
                        <Clock className="w-3.5 h-3.5" strokeWidth={2.5} />
                        {item.updatedAt}
                        {item.watcherCallSign && (
                          <span>• WATCHER: {item.watcherCallSign}</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5">
                    {typeof item.xpDelta === "number" && (
                      <span className="font-display text-[11px] font-bold uppercase bg-[#FFE600] border-2 border-black px-2 py-0.5 flex items-center gap-1">
                        <Zap className="w-3 h-3 fill-black" />+{item.xpDelta} XP
                      </span>
                    )}
                    <span
                      className={[
                        "font-display text-[11px] font-bold uppercase border-2 border-black shadow-[2px_2px_0px_#000] px-2.5 py-1",
                        resultBg,
                      ].join(" ")}
                    >
                      {resultLabel}
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

/* ==================== PROFILE VIEW ==================== */
export function ProfileView({
  currentUser,
  mode,
  socketConnected,
  geoStatus,
  onPingRadar,
  onLogout,
  onUpdateProfile,
}: {
  currentUser: PublicFighterCard;
  mode: ConnectionMode;
  socketConnected: boolean;
  geoStatus: string;
  onPingRadar: () => void;
  onLogout: () => void;
  onUpdateProfile: (payload: {
    heightCm: number;
    weightKg: number;
    fightingStyle: string;
    city: string;
  }) => Promise<void>;
}) {
  const rankTier = getRankTier(currentUser.rank);
  const winRate = getWinRate(currentUser.wins, currentUser.losses);
  const isWatcherAccount = currentUser.accountTag === "WATCHER";

  const [editing, setEditing] = useState(false);
  const [heightInput, setHeightInput] = useState(String(currentUser.heightCm || ""));
  const [weightInput, setWeightInput] = useState(String(currentUser.weightKg || ""));
  const [styleInput, setStyleInput] = useState(currentUser.fightingStyle || "");
  const [cityInput, setCityInput] = useState(currentUser.city || "");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);

  useEffect(() => {
    setHeightInput(String(currentUser.heightCm || ""));
    setWeightInput(String(currentUser.weightKg || ""));
    setStyleInput(currentUser.fightingStyle || "");
    setCityInput(currentUser.city || "");
  }, [currentUser.heightCm, currentUser.weightKg, currentUser.fightingStyle, currentUser.city]);

  const handleOpenEdit = () => {
    setSaveError(null);
    setSaveSuccess(null);
    setHeightInput(String(currentUser.heightCm || ""));
    setWeightInput(String(currentUser.weightKg || ""));
    setStyleInput(currentUser.fightingStyle || "");
    setCityInput(currentUser.city || "");
    setEditing((v) => !v);
  };

  const handleSaveStats = async (e: FormEvent) => {
    e.preventDefault();
    setSaveError(null);
    setSaveSuccess(null);

    const parsedHeight = Number(heightInput);
    const parsedWeight = Number(weightInput);
    const trimmedStyle = styleInput.trim();
    const trimmedCity = cityInput.trim().toLowerCase();

    if (!Number.isFinite(parsedHeight) || parsedHeight < 120 || parsedHeight > 250) {
      setSaveError("Height must be a number between 120 cm and 250 cm.");
      return;
    }
    if (!Number.isFinite(parsedWeight) || parsedWeight < 35 || parsedWeight > 200) {
      setSaveError("Weight must be a number between 35 kg and 200 kg.");
      return;
    }
    if (trimmedStyle.length < 2) {
      setSaveError("Fighting style must be at least 2 characters.");
      return;
    }
    if (trimmedCity.length < 2) {
      setSaveError("City must be at least 2 characters.");
      return;
    }

    setSaving(true);
    try {
      await onUpdateProfile({
        heightCm: parsedHeight,
        weightKg: parsedWeight,
        fightingStyle: trimmedStyle,
        city: trimmedCity,
      });
      setSaveSuccess(`Saved — Weight class: ${getWeightClass(parsedWeight)}`);
      setEditing(false);
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : "Could not save profile stats."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="w-full h-full overflow-y-auto spar-scroll p-4 pb-24 lg:p-6 lg:pb-8">
      <div className="max-w-3xl mx-auto flex flex-col gap-5">
        <div className="comic-panel-lg p-5 comic-halftone flex flex-col sm:flex-row gap-5 items-center sm:items-start">
          <div className="relative shrink-0">
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-[#FF3366] border-[3px] border-black translate-x-1.5 translate-y-1.5"
            />
            <img
              src={currentUser.avatarUrl}
              alt={currentUser.callSign}
              className="relative z-10 w-28 h-32 object-cover border-[3px] border-black bg-[#12132A]"
            />
          </div>

          <div className="flex-1 text-center sm:text-left">
            <div className="flex flex-wrap items-center justify-center sm:justify-between gap-2">
              <div className="font-display text-[11px] font-bold uppercase text-black/75">
                PUBLIC FIGHTER CARD // {formatCityDisplay(currentUser.city)}
              </div>
              <button
                type="button"
                onClick={handleOpenEdit}
                className="comic-btn cursor-pointer bg-[#FFE600] hover:bg-[#00F0FF] px-2.5 py-1 font-display text-[10px] font-bold uppercase flex items-center gap-1"
              >
                {editing ? (
                  <>
                    <X className="w-3.5 h-3.5" strokeWidth={2.8} />
                    CANCEL
                  </>
                ) : (
                  <>
                    <Pencil className="w-3.5 h-3.5" strokeWidth={2.6} />
                    EDIT STATS
                  </>
                )}
              </button>
            </div>
            <h1 className="font-display text-[36px] font-bold uppercase leading-none mt-0.5">
              {currentUser.callSign}
            </h1>

            <div className="flex flex-wrap justify-center sm:justify-start gap-2 mt-3">
              <span
                className={[
                  "font-display text-[11px] font-bold uppercase border-2 border-black px-2 py-0.5",
                  rankTier.badgeBg,
                  rankTier.badgeText,
                ].join(" ")}
              >
                {rankTier.label} ({currentUser.rank})
              </span>
              <span className="font-display text-[11px] font-bold uppercase bg-[#00F0FF] border-2 border-black px-2 py-0.5">
                {getWeightClass(currentUser.weightKg)}
              </span>
              <span className="font-display text-[11px] font-bold uppercase bg-white border-2 border-black px-2 py-0.5">
                {watcherTierLabel(currentUser.watcherTier)}
              </span>
              <span
                className={[
                  "font-display text-[11px] font-bold uppercase border-2 border-black px-2 py-0.5",
                  isWatcherAccount ? "bg-[#00F0FF]" : "bg-[#FFE600]",
                ].join(" ")}
              >
                TAG: {currentUser.accountTag ?? "FIGHTER"}
              </span>
              {!isWatcherAccount && currentUser.watcherApplication?.status && currentUser.watcherApplication.status !== "NONE" && (
                <span className="font-display text-[11px] font-bold uppercase bg-[#FFFDF5] border-2 border-black px-2 py-0.5">
                  WATCHER APP: {currentUser.watcherApplication.status}
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mt-4">
              <StatTile label="HEIGHT" value={cmToFeetInches(currentUser.heightCm)} />
              <StatTile label="WEIGHT" value={`${kgToLbs(currentUser.weightKg)} LBS`} />
              <StatTile label="RECORD" value={`${currentUser.wins}W-${currentUser.losses}L`} />
              <StatTile label="WIN RATE" value={`${winRate}%`} />
            </div>

            {saveSuccess && !editing && (
              <div className="mt-3 bg-[#4ADE80] border-2 border-black px-3 py-1.5 font-display text-[11px] font-bold uppercase text-black flex items-center justify-center sm:justify-start gap-1.5">
                <Check className="w-4 h-4 shrink-0" strokeWidth={2.8} />
                {saveSuccess}
              </div>
            )}
          </div>
        </div>

        {editing && (
          <form
            onSubmit={handleSaveStats}
            className="comic-panel-lg p-5 bg-[#FFFDF5] flex flex-col gap-3.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b-[2.5px] border-black pb-2">
              <h2 className="font-display text-[16px] font-bold uppercase">
                EDIT PHYSICAL STATS &amp; PROFILE
              </h2>
              <span className="font-display text-[10px] font-bold uppercase bg-[#00F0FF] border-2 border-black px-2 py-0.5">
                CLASS:{" "}
                {Number.isFinite(Number(weightInput)) && Number(weightInput) >= 35
                  ? getWeightClass(Number(weightInput))
                  : "—"}
              </span>
            </div>

            {saveError && (
              <div
                role="alert"
                className="bg-[#FF3366] text-white border-2 border-black px-3 py-2 font-display text-[11px] font-bold uppercase"
              >
                {saveError}
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="flex flex-col gap-1">
                <span className="font-display text-[10px] font-bold uppercase tracking-[0.05em]">
                  HEIGHT (CM) • 120–250
                </span>
                <input
                  type="number"
                  step="any"
                  min={120}
                  max={250}
                  required
                  value={heightInput}
                  onChange={(e) => setHeightInput(e.target.value)}
                  className="bg-white border-[2.5px] border-black px-3 py-2 font-display text-sm font-bold focus:outline-none focus:bg-[#FFE600]/20"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-display text-[10px] font-bold uppercase tracking-[0.05em]">
                  WEIGHT (KG) • 35–200
                </span>
                <input
                  type="number"
                  step="any"
                  min={35}
                  max={200}
                  required
                  value={weightInput}
                  onChange={(e) => setWeightInput(e.target.value)}
                  className="bg-white border-[2.5px] border-black px-3 py-2 font-display text-sm font-bold focus:outline-none focus:bg-[#FFE600]/20"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-display text-[10px] font-bold uppercase tracking-[0.05em]">
                  FIGHTING STYLE
                </span>
                <input
                  type="text"
                  minLength={2}
                  maxLength={60}
                  required
                  value={styleInput}
                  onChange={(e) => setStyleInput(e.target.value)}
                  className="bg-white border-[2.5px] border-black px-3 py-2 font-display text-sm font-bold uppercase focus:outline-none focus:bg-[#FFE600]/20"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-display text-[10px] font-bold uppercase tracking-[0.05em]">
                  CITY
                </span>
                <input
                  type="text"
                  minLength={2}
                  maxLength={80}
                  required
                  value={cityInput}
                  onChange={(e) => setCityInput(e.target.value)}
                  className="bg-white border-[2.5px] border-black px-3 py-2 font-display text-sm font-bold lowercase focus:outline-none focus:bg-[#FFE600]/20"
                />
              </label>
            </div>

            <div className="flex flex-wrap gap-2.5 pt-1">
              <button
                type="submit"
                disabled={saving}
                className="comic-btn cursor-pointer disabled:opacity-60 bg-[#FFE600] hover:bg-[#4ADE80] px-4 py-2 font-display text-[13px] font-bold uppercase flex items-center gap-1.5"
              >
                {saving ? (
                  <Loader2 className="w-4 h-4 animate-spin" strokeWidth={2.8} />
                ) : (
                  <Check className="w-4 h-4" strokeWidth={3} />
                )}
                {saving ? "SAVING…" : "SAVE STATS"}
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => setEditing(false)}
                className="comic-btn cursor-pointer disabled:opacity-60 bg-[#FFFDF5] hover:bg-[#e5e7eb] px-4 py-2 font-display text-[13px] font-bold uppercase"
              >
                CANCEL
              </button>
            </div>
          </form>
        )}

        <div className="comic-panel p-4 flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-black pb-2">
            <div className="font-display text-[14px] font-bold uppercase flex items-center gap-2">
              {mode === "live" && socketConnected ? (
                <Wifi className="w-4 h-4 text-[#16a34a]" strokeWidth={2.6} />
              ) : (
                <WifiOff className="w-4 h-4 text-[#FF3366]" strokeWidth={2.6} />
              )}
              CONNECTION: {mode === "demo" ? "OFFLINE DEMO" : socketConnected ? "LIVE" : "DISCONNECTED"}
            </div>
            <span className="font-display text-[10px] font-bold uppercase bg-[#FFE600] border-2 border-black px-2 py-0.5">
              GPS: {geoStatus}
            </span>
          </div>

          <div className="font-display text-[11px] font-bold uppercase text-black/80">
            BACKEND: <code className="bg-black/10 px-1.5 py-0.5">{API_BASE_URL}</code>
          </div>

          <div className="flex flex-wrap gap-2.5 pt-1">
            {mode === "live" && (
              <button
                type="button"
                onClick={onPingRadar}
                className="comic-btn cursor-pointer bg-[#00F0FF] px-3.5 py-2 font-display text-[12px] font-bold uppercase flex items-center gap-1.5"
              >
                <Radio className="w-4 h-4" />
                PING RADAR NOW
              </button>
            )}
            <button
              type="button"
              onClick={onLogout}
              className="comic-btn cursor-pointer bg-[#FF3366] text-white px-3.5 py-2 font-display text-[12px] font-bold uppercase flex items-center gap-1.5"
            >
              <LogOut className="w-4 h-4" />
              {mode === "demo" ? "SIGN IN TO LIVE BACKEND" : "LOG OUT"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function StatTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-white border-2 border-black shadow-[2px_2px_0px_#000] px-2.5 py-2">
      <div className="font-display text-[9px] font-bold uppercase text-black/65">{label}</div>
      <div className="font-display text-[15px] font-bold uppercase text-black">{value}</div>
    </div>
  );
}
