/**
 * Watch-only dashboard rendered whenever activeMode === "USER".
 * Displays live fighter streams and the public leaderboard without radar or challenge controls.
 */
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeftRight,
  Glasses,
  Loader2,
  Lock,
  LogOut,
  Radio,
  RefreshCw,
  Search,
  Swords,
  Trophy,
  Tv,
  User,
  Video,
  X,
} from "lucide-react";
import type {
  ActiveMode,
  ConnectionMode,
  LeaderboardEntry,
  LiveFightEntry,
  LiveFightPublicFighter,
  PublicFighterCard,
} from "../types";
import { resolveAvatarUrl } from "../data/avatars";
import { sparApi } from "../lib/api";
import { MatchLiveStream } from "./MatchLiveStream";
import {
  cmToFeetInches,
  formatCityDisplay,
  getRankTier,
  getWinRate,
  kgToLbs,
} from "../utils/formatters";

interface UserDashboardProps {
  authToken: string | null;
  currentUser: PublicFighterCard;
  liveMatches: LiveFightEntry[];
  leaderboard: LeaderboardEntry[];
  mode: ConnectionMode;
  socketConnected: boolean;
  loadingLive: boolean;
  switchingMode?: boolean;
  onRefreshLive: () => void;
  onSwitchMode: (targetMode: ActiveMode) => void;
  onLogout: () => void;
}

type UserTab = "live" | "leaderboard" | "profile";

function FighterMiniCard({
  fighter,
  corner,
  accent,
}: {
  fighter: LiveFightPublicFighter;
  corner: string;
  accent: string;
}) {
  const rankTier = getRankTier(fighter.rank);
  const avatar = resolveAvatarUrl(fighter.avatarUrl, fighter.callSign);

  return (
    <div className="bg-white border-[2.5px] border-black p-3 flex items-center gap-3 min-w-0">
      <div className="relative shrink-0">
        <div
          aria-hidden="true"
          className={`absolute inset-0 ${accent} border-2 border-black translate-x-1 translate-y-1`}
        />
        <img
          src={avatar}
          alt={fighter.callSign}
          className="relative z-10 w-14 h-16 object-cover border-2 border-black bg-[#12132A]"
        />
      </div>
      <div className="min-w-0 flex-1 leading-tight">
        <div className="flex items-center gap-1.5 mb-0.5">
          <span
            className={`font-display text-[9px] font-bold uppercase ${accent} border border-black px-1.5 py-0.5`}
          >
            {corner}
          </span>
          <span
            className={`font-display text-[9px] font-bold uppercase border border-black px-1.5 py-0.5 ${rankTier.badgeBg} ${rankTier.badgeText}`}
          >
            {rankTier.label}
          </span>
        </div>
        <div className="font-display text-[18px] font-bold uppercase text-black truncate">
          {fighter.callSign}
        </div>
        <div className="font-display text-[10px] font-bold uppercase text-black/80 truncate">
          {fighter.fightingStyle}
        </div>
        <div className="font-display text-[10px] font-bold uppercase text-black/70 mt-0.5">
          {fighter.heightCm > 0 ? cmToFeetInches(fighter.heightCm) : "—"} •{" "}
          {fighter.weightKg > 0 ? `${kgToLbs(fighter.weightKg)} lbs` : "—"} •{" "}
          {fighter.wins}W-{fighter.losses}L
        </div>
      </div>
    </div>
  );
}

/**
 * Dedicated watch-only shell rendered whenever `user.activeMode === "USER"`.
 * Completely hides RadarMap, Challenge buttons, Incoming Challenge modals,
 * Watcher HQ, and Watcher Application.
 *
 * - Permanent `USER` accounts see NO mode switcher and NO upgrade/apply options.
 * - `FIGHTER` accounts in USER mode see "BACK TO FIGHTER MODE".
 * - `WATCHER` accounts in USER mode see "BACK TO WATCHER HQ".
 */
export function UserDashboard({
  authToken,
  currentUser,
  liveMatches,
  leaderboard,
  mode,
  socketConnected,
  loadingLive,
  switchingMode = false,
  onRefreshLive,
  onSwitchMode,
  onLogout,
}: UserDashboardProps) {
  const [tab, setTab] = useState<UserTab>("live");
  const [query, setQuery] = useState("");
  const [watchingMatch, setWatchingMatch] = useState<LiveFightEntry | null>(null);
  const [viewerCreds, setViewerCreds] = useState<{
    matchId: string;
    token: string;
    wsUrl: string;
  } | null>(null);
  const [loadingToken, setLoadingToken] = useState(false);
  const [viewerError, setViewerError] = useState<string | null>(null);

  const activeWatchIdRef = useRef<string | null>(null);

  const handleCloseWatch = () => {
    activeWatchIdRef.current = null;
    setWatchingMatch(null);
    setViewerCreds(null);
    setViewerError(null);
    setLoadingToken(false);
  };

  const handleWatchMatch = async (match: LiveFightEntry) => {
    activeWatchIdRef.current = match.matchId;
    setWatchingMatch(match);
    setViewerCreds(null);
    setViewerError(null);

    if (!authToken) {
      setViewerError("Live video requires a signed-in live session.");
      return;
    }

    setLoadingToken(true);
    try {
      const creds = await sparApi.getStreamToken(authToken, match.matchId);
      if (activeWatchIdRef.current !== match.matchId) return;
      setViewerCreds({
        matchId: match.matchId,
        token: creds.token,
        wsUrl: creds.wsUrl,
      });
    } catch (err) {
      if (activeWatchIdRef.current !== match.matchId) return;
      setViewerError(
        err instanceof Error ? err.message : "Could not connect to live stream"
      );
    } finally {
      if (activeWatchIdRef.current === match.matchId) {
        setLoadingToken(false);
      }
    }
  };

  // Close the viewer modal if the Watcher ends the broadcast
  useEffect(() => {
    if (!watchingMatch) return;
    const stillLive = liveMatches.some((m) => m.matchId === watchingMatch.matchId);
    if (!stillLive) {
      handleCloseWatch();
    }
  }, [liveMatches, watchingMatch]);

  const accountTag = currentUser.accountTag ?? "USER";
  const canReturnToFighter = accountTag === "FIGHTER";
  const canReturnToWatcher = accountTag === "WATCHER";
  const hasModeReturn = canReturnToFighter || canReturnToWatcher;

  const filteredLeaderboard = leaderboard.filter(
    (e) =>
      e.callSign.toLowerCase().includes(query.toLowerCase()) ||
      e.fightingStyle.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="h-[100dvh] w-full flex flex-col bg-[#12132A] overflow-hidden">
      {/* Desktop Header */}
      <header className="hidden lg:flex relative z-30 h-[72px] w-full bg-[#00F0FF] border-b-[4px] border-black select-none shrink-0 items-stretch justify-between overflow-hidden">
        <div className="spar-logo-slash relative flex items-center gap-3 bg-[#FFE600] pl-5 pr-12 border-r-[5px] border-black shrink-0">
          <Tv className="w-9 h-9 text-black shrink-0" strokeWidth={2.6} />
          <div className="leading-none">
            <div className="font-display text-[32px] font-bold italic tracking-tight text-[#FF3366] [text-shadow:2.5px_2.5px_0px_#000] leading-[0.9]">
              SPAR
            </div>
            <div className="font-display text-[10px] font-bold tracking-[0.08em] text-black mt-0.5 whitespace-nowrap">
              // USER MODE • WATCH ONLY
            </div>
          </div>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-[-12px] right-[-10px] bottom-[-12px] w-[5px] bg-black rotate-[11deg]"
          />
        </div>

        <nav className="flex items-center gap-3 px-4">
          <button
            type="button"
            onClick={() => setTab("live")}
            className={[
              "comic-btn cursor-pointer font-display font-bold uppercase text-[14px] px-4 py-1.5 flex items-center gap-2",
              tab === "live" ? "bg-[#FFE600]" : "bg-[#FFFDF5]",
            ].join(" ")}
          >
            <Video className="w-4 h-4 text-[#FF3366]" strokeWidth={2.6} />
            LIVE FIGHTS
            {liveMatches.length > 0 && (
              <span className="bg-[#FF3366] text-white border-2 border-black px-1.5 text-[10px] leading-tight">
                {liveMatches.length}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setTab("leaderboard")}
            className={[
              "comic-btn cursor-pointer font-display font-bold uppercase text-[14px] px-4 py-1.5 flex items-center gap-2",
              tab === "leaderboard" ? "bg-[#FFE600]" : "bg-[#FFFDF5]",
            ].join(" ")}
          >
            <Trophy className="w-4 h-4" strokeWidth={2.6} />
            LEADERBOARD
          </button>
        </nav>

        <div className="flex items-center pr-5 pl-2 gap-2.5 shrink-0">
          {/* Strictly hidden for permanent USER accounts */}
          {canReturnToFighter && (
            <button
              type="button"
              disabled={switchingMode}
              onClick={() => onSwitchMode("FIGHTER")}
              className="comic-btn cursor-pointer disabled:opacity-60 bg-[#FF3366] text-white hover:bg-[#FFE600] hover:text-black px-3.5 py-2 font-display text-[11px] font-bold uppercase flex items-center gap-1.5 whitespace-nowrap"
            >
              <Swords className="w-4 h-4" strokeWidth={2.6} />
              {switchingMode ? "SWITCHING…" : "BACK TO FIGHTER MODE"}
            </button>
          )}
          {canReturnToWatcher && (
            <div className="flex items-center bg-[#12132A] border-[3px] border-black shadow-[3px_3px_0px_#000] p-0.5 gap-0.5">
              {(["WATCHER", "FIGHTER", "USER"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  disabled={switchingMode || m === "USER"}
                  onClick={() => onSwitchMode(m)}
                  className={[
                    "cursor-pointer disabled:cursor-default px-2 py-1 font-display text-[10px] font-bold uppercase whitespace-nowrap",
                    m === "USER"
                      ? "bg-[#FFE600] text-black"
                      : "bg-transparent text-[#FFFDF5] hover:bg-[#00F0FF] hover:text-black",
                  ].join(" ")}
                >
                  {m}
                </button>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={() => setTab("profile")}
            className="comic-btn cursor-pointer bg-[#FFFDF5] px-3 py-1.5 text-left leading-tight"
          >
            <div className="font-display text-[12px] font-bold uppercase whitespace-nowrap">
              {currentUser.callSign}
            </div>
            <div className="flex items-center gap-1 font-display text-[10px] font-bold uppercase text-black/80">
              <span
                className={[
                  "w-2 h-2 rounded-full border border-black",
                  mode === "demo"
                    ? "bg-[#FFE600]"
                    : socketConnected
                      ? "bg-[#16a34a] animate-pulse"
                      : "bg-[#FF3366]",
                ].join(" ")}
              />
              {accountTag} • USER VIEW
            </div>
          </button>

          <button
            type="button"
            onClick={onLogout}
            aria-label="Log out"
            className="comic-btn cursor-pointer w-10 h-10 bg-[#FFFDF5] hover:bg-[#FFE600] flex items-center justify-center"
          >
            <LogOut className="w-4 h-4" strokeWidth={2.6} />
          </button>
        </div>
      </header>

      {/* Mobile Compact Header */}
      <header className="flex lg:hidden relative z-30 h-[58px] w-full bg-[#00F0FF] border-b-[3px] border-black px-3.5 items-center justify-between shrink-0">
        <div className="flex items-center gap-2">
          <Tv className="w-6 h-6 text-black" strokeWidth={2.6} />
          <div className="leading-none">
            <div className="font-display text-[20px] font-bold italic text-black">SPAR</div>
            <div className="font-display text-[9px] font-bold uppercase text-black/80">
              // USER MODE
            </div>
          </div>
        </div>
        {hasModeReturn && (
          <button
            type="button"
            disabled={switchingMode}
            onClick={() => onSwitchMode(canReturnToFighter ? "FIGHTER" : "WATCHER")}
            className="bg-[#FF3366] text-white border-2 border-black shadow-[2px_2px_0px_#000] px-2.5 py-1 font-display text-[10px] font-bold uppercase flex items-center gap-1"
          >
            <ArrowLeftRight className="w-3 h-3" />
            {canReturnToFighter ? "FIGHTER" : "WATCHER"}
          </button>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1 min-h-0 overflow-y-auto spar-scroll p-4 pb-24 lg:p-6 lg:pb-8">
        {/* TAB 1: LIVE FIGHTS */}
        {tab === "live" && (
          <div className="max-w-5xl mx-auto flex flex-col gap-5">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-1.5 bg-[#FF3366] text-white border-[3px] border-black shadow-[3px_3px_0px_#000] px-2.5 py-0.5 font-display text-[11px] font-bold uppercase -rotate-1 mb-1">
                  <Radio className="w-3.5 h-3.5 animate-pulse" />
                  WATCH-ONLY FEED • NO GPS EXPOSED
                </div>
                <h1 className="font-display text-[30px] lg:text-[36px] font-bold uppercase text-[#FFFDF5] [text-shadow:3px_3px_0px_#000] leading-none">
                  LIVE FIGHTS
                </h1>
              </div>

              <button
                type="button"
                onClick={onRefreshLive}
                disabled={loadingLive}
                className="comic-btn cursor-pointer bg-[#FFE600] px-3.5 py-2 font-display text-[12px] font-bold uppercase flex items-center gap-1.5"
              >
                <RefreshCw
                  className={`w-4 h-4 ${loadingLive ? "animate-spin" : ""}`}
                  strokeWidth={2.6}
                />
                REFRESH
              </button>
            </div>

            {liveMatches.length === 0 ? (
              <div className="comic-panel-lg p-10 text-center comic-halftone-subtle flex flex-col items-center gap-2">
                <Tv className="w-12 h-12 text-black/60" strokeWidth={2.4} />
                <h2 className="font-display text-[22px] font-bold uppercase">
                  NO LIVE STREAMS RIGHT NOW
                </h2>
                <p className="font-sans text-sm text-black/75 max-w-md">
                  When a certified Watcher starts broadcasting a verified 1v1 bout, it will
                  appear here automatically in real time.
                </p>
              </div>
            ) : (
              <div className="grid gap-4">
                {liveMatches.map((match) => (
                  <article
                    key={match.matchId}
                    className="comic-panel-lg p-4 flex flex-col gap-3 comic-halftone-subtle"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b-[2.5px] border-black pb-2">
                      <div className="flex items-center gap-2">
                        <span className="bg-[#FF3366] text-white border-2 border-black px-2 py-0.5 font-display text-[10px] font-bold uppercase animate-pulse flex items-center gap-1">
                          <span className="w-2 h-2 rounded-full bg-white" />
                          LIVE
                        </span>
                        <span className="font-display text-[12px] font-bold uppercase text-black/80">
                          {formatCityDisplay(match.city)}
                        </span>
                      </div>
                      <span className="font-display text-[11px] font-bold uppercase flex items-center gap-1 text-black/75">
                        <Glasses className="w-4 h-4" strokeWidth={2.5} />
                        WATCHER: {match.stream.watcherCallSign}
                      </span>
                    </div>

                    <div className="grid gap-3 md:grid-cols-[1fr_auto_1fr] items-center">
                      <FighterMiniCard
                        fighter={match.fighterA}
                        corner="FIGHTER A"
                        accent="bg-[#FFE600]"
                      />
                      <div className="font-display text-[24px] font-bold italic text-[#FF3366] [text-shadow:2px_2px_0px_#000] text-center">
                        VS
                      </div>
                      <FighterMiniCard
                        fighter={match.fighterB}
                        corner="FIGHTER B"
                        accent="bg-[#00F0FF]"
                      />
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="font-display text-[10px] font-bold uppercase text-black/65 flex items-center gap-1">
                        <Lock className="w-3.5 h-3.5" />
                        LOCATION &amp; PRIVATE IDs HIDDEN
                      </span>
                      <button
                        type="button"
                        onClick={() => handleWatchMatch(match)}
                        className="comic-btn cursor-pointer bg-[#FFE600] hover:bg-[#FF3366] hover:text-white px-4 py-2 font-display text-[13px] font-bold uppercase flex items-center gap-2"
                      >
                        <Video className="w-4 h-4" strokeWidth={2.6} />
                        WATCH LIVE
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: LEADERBOARD */}
        {tab === "leaderboard" && (
          <div className="max-w-5xl mx-auto flex flex-col gap-5">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <div className="inline-block bg-[#FFE600] text-black border-[3px] border-black shadow-[3px_3px_0px_#000] px-2.5 py-0.5 font-display text-[11px] font-bold uppercase -rotate-1 mb-1">
                  PUBLIC RANKINGS • FIGHTERS ONLY
                </div>
                <h1 className="font-display text-[30px] lg:text-[36px] font-bold uppercase text-[#FFFDF5] [text-shadow:3px_3px_0px_#000] leading-none">
                  FIGHTER LEADERBOARD
                </h1>
              </div>

              <label className="relative flex items-center">
                <Search className="w-4 h-4 absolute left-3 text-black" strokeWidth={2.8} />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="FILTER FIGHTER / STYLE..."
                  className="bg-[#FFFDF5] border-[3px] border-black shadow-[3px_3px_0px_#000] pl-9 pr-3 py-2 font-display text-[12px] font-bold uppercase placeholder:text-black/45 focus:outline-none w-[240px]"
                />
              </label>
            </div>

            <div className="comic-panel-lg overflow-hidden">
              {filteredLeaderboard.length === 0 ? (
                <div className="p-8 text-center font-display text-[15px] font-bold uppercase text-black/70">
                  NO RANKED FIGHTERS FOUND
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-[#FFE600] border-b-[3px] border-black font-display text-[11px] font-bold uppercase">
                        <th className="py-2.5 px-3">RANK</th>
                        <th className="py-2.5 px-3">FIGHTER</th>
                        <th className="py-2.5 px-3 hidden sm:table-cell">STYLE</th>
                        <th className="py-2.5 px-3 hidden md:table-cell">HT / WT</th>
                        <th className="py-2.5 px-3">TIER</th>
                        <th className="py-2.5 px-3 text-right">RECORD</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredLeaderboard.map((entry, idx) => {
                        const tier = getRankTier(entry.rank);
                        return (
                          <tr
                            key={entry._id}
                            className="border-b-2 border-black/80 last:border-b-0 hover:bg-[#e0fcff] transition-colors"
                          >
                            <td className="py-2.5 px-3 font-display text-[18px] font-bold">
                              #{idx + 1}
                            </td>
                            <td className="py-2.5 px-3">
                              <div className="flex items-center gap-2.5">
                                <img
                                  src={resolveAvatarUrl(entry.avatarUrl, entry.callSign)}
                                  alt={entry.callSign}
                                  className="w-9 h-10 object-cover border-2 border-black bg-[#12132A] shrink-0"
                                />
                                <span className="font-display text-[15px] font-bold uppercase">
                                  {entry.callSign}
                                </span>
                              </div>
                            </td>
                            <td className="py-2.5 px-3 hidden sm:table-cell font-display text-[12px] font-bold uppercase">
                              {entry.fightingStyle}
                            </td>
                            <td className="py-2.5 px-3 hidden md:table-cell font-display text-[11px] font-bold uppercase text-black/80">
                              {entry.heightCm ? cmToFeetInches(entry.heightCm) : "—"} /{" "}
                              {entry.weightKg ? `${kgToLbs(entry.weightKg)} LBS` : "—"}
                            </td>
                            <td className="py-2.5 px-3">
                              <span
                                className={`inline-block font-display text-[10px] font-bold uppercase border-2 border-black px-2 py-0.5 ${tier.badgeBg} ${tier.badgeText}`}
                              >
                                {tier.label}
                              </span>
                            </td>
                            <td className="py-2.5 px-3 text-right font-display text-[13px] font-bold uppercase whitespace-nowrap">
                              {entry.wins}W-{entry.losses}L ({getWinRate(entry.wins, entry.losses)}%)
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
        )}

        {/* TAB 3: PROFILE */}
        {tab === "profile" && (
          <div className="max-w-2xl mx-auto flex flex-col gap-5">
            <div className="comic-panel-lg p-6 comic-halftone flex flex-col gap-4">
              <div className="flex items-center gap-4">
                <img
                  src={currentUser.avatarUrl}
                  alt={currentUser.callSign}
                  className="w-20 h-24 object-cover border-[3px] border-black bg-[#12132A]"
                />
                <div>
                  <span className="inline-block bg-[#00F0FF] border-2 border-black px-2 py-0.5 font-display text-[10px] font-bold uppercase">
                    ACCOUNT TAG: {accountTag}
                  </span>
                  <h1 className="font-display text-[32px] font-bold uppercase leading-tight mt-1">
                    {currentUser.callSign}
                  </h1>
                  <p className="font-sans text-xs text-black/75 mt-0.5">
                    {accountTag === "USER"
                      ? "Permanent watch-only account. User accounts cannot switch to Fighter or Watcher."
                      : `Currently viewing in USER mode. Switch back anytime to your ${accountTag} controls.`}
                  </p>
                </div>
              </div>

              <div className="border-t-[2.5px] border-black pt-4 flex flex-wrap gap-3">
                {hasModeReturn && (
                  <button
                    type="button"
                    disabled={switchingMode}
                    onClick={() => onSwitchMode(canReturnToFighter ? "FIGHTER" : "WATCHER")}
                    className="comic-btn cursor-pointer disabled:opacity-60 bg-[#FFE600] hover:bg-[#4ADE80] px-4 py-2.5 font-display text-[13px] font-bold uppercase flex items-center gap-2"
                  >
                    {canReturnToFighter ? <Swords className="w-4 h-4" /> : <Glasses className="w-4 h-4" />}
                    {canReturnToFighter ? "BACK TO FIGHTER MODE" : "BACK TO WATCHER HQ"}
                  </button>
                )}
                {canReturnToWatcher && (
                  <button
                    type="button"
                    disabled={switchingMode}
                    onClick={() => onSwitchMode("FIGHTER")}
                    className="comic-btn cursor-pointer disabled:opacity-60 bg-[#00F0FF] hover:bg-[#4ADE80] px-4 py-2.5 font-display text-[13px] font-bold uppercase flex items-center gap-2"
                  >
                    <Swords className="w-4 h-4" />
                    SWITCH TO FIGHTER MODE
                  </button>
                )}
                <button
                  type="button"
                  onClick={onLogout}
                  className="comic-btn cursor-pointer bg-[#FF3366] text-white px-4 py-2.5 font-display text-[13px] font-bold uppercase flex items-center gap-2"
                >
                  <LogOut className="w-4 h-4" strokeWidth={2.6} />
                  LOG OUT
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Mobile Bottom Nav */}
      <nav className="flex lg:hidden fixed bottom-0 left-0 right-0 z-40 h-[62px] bg-[#FFFDF5] border-t-[3px] border-black items-stretch justify-around px-1">
        {(
          [
            { id: "live", label: "LIVE FIGHTS", icon: Tv },
            { id: "leaderboard", label: "RANKINGS", icon: Trophy },
            { id: "profile", label: "PROFILE", icon: User },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={[
                "flex-1 flex flex-col items-center justify-center gap-0.5 cursor-pointer",
                active ? "bg-[#00F0FF] text-black" : "bg-[#FFFDF5] text-black/75",
              ].join(" ")}
            >
              <Icon className="w-5 h-5" strokeWidth={2.5} />
              <span className="font-display text-[9px] font-bold uppercase">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Read-Only Live Stream Viewer Modal */}
      {watchingMatch && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-[#12132A]/85 backdrop-blur-[2px] flex items-center justify-center p-4"
        >
          <div className="relative w-full max-w-3xl">
            <div className="relative z-10 comic-panel-lg p-4 lg:p-5 flex flex-col gap-4">
              <div className="flex items-center justify-between gap-2 border-b-[3px] border-black pb-2">
                <div className="flex items-center gap-2">
                  <span className="bg-[#FF3366] text-white border-2 border-black px-2 py-0.5 font-display text-[10px] font-bold uppercase animate-pulse">
                    ● LIVE
                  </span>
                  <span className="font-display text-[18px] font-bold uppercase">
                    {watchingMatch.fighterA.callSign} VS {watchingMatch.fighterB.callSign}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleCloseWatch}
                  aria-label="Close live stream"
                  className="comic-btn cursor-pointer w-8 h-8 bg-[#FFFDF5] flex items-center justify-center hover:bg-[#FFE600]"
                >
                  <X className="w-4 h-4" strokeWidth={3} />
                </button>
              </div>

              {viewerCreds ? (
                <MatchLiveStream
                  wsUrl={viewerCreds.wsUrl}
                  token={viewerCreds.token}
                  mode="view"
                  onLeave={handleCloseWatch}
                />
              ) : (
                <div className="w-full aspect-video bg-[#12132A] border-[3px] border-black flex flex-col items-center justify-center text-[#FFFDF5] p-6 text-center gap-2">
                  {loadingToken ? (
                    <>
                      <Loader2 className="w-10 h-10 text-[#FFE600] animate-spin" strokeWidth={2.5} />
                      <div className="font-display text-[18px] font-bold uppercase text-[#FFE600]">
                        CONNECTING TO {watchingMatch.stream.watcherCallSign}…
                      </div>
                    </>
                  ) : (
                    <>
                      <Video className="w-10 h-10 text-[#FF3366]" strokeWidth={2.4} />
                      <div className="font-display text-[16px] font-bold uppercase text-[#FF3366]">
                        {viewerError ?? "STREAM UNAVAILABLE"}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleWatchMatch(watchingMatch)}
                        className="comic-btn cursor-pointer bg-[#FFE600] text-black px-4 py-1.5 font-display text-[12px] font-bold uppercase mt-1"
                      >
                        RETRY
                      </button>
                    </>
                  )}
                  <div className="font-sans text-xs text-[#FFFDF5]/70 max-w-md mt-1">
                    Read-only feed for Bout #{watchingMatch.matchId.slice(-6).toUpperCase()}{" "}
                    ({formatCityDisplay(watchingMatch.city)}). Exact meetup location and
                    fighter private identities stay hidden.
                  </div>
                </div>
              )}

              <div className="grid gap-3 sm:grid-cols-2">
                <FighterMiniCard
                  fighter={watchingMatch.fighterA}
                  corner="FIGHTER A"
                  accent="bg-[#FFE600]"
                />
                <FighterMiniCard
                  fighter={watchingMatch.fighterB}
                  corner="FIGHTER B"
                  accent="bg-[#00F0FF]"
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}