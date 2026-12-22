import { ArrowLeftRight, Bell, Crosshair, Glasses, LogOut, Shield, Swords, Trophy, User } from "lucide-react";
import type { ActiveMode, ConnectionMode, NavTab, PublicFighterCard } from "../types";
import { formatCityDisplay } from "../utils/formatters";

interface NavbarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  currentUser: PublicFighterCard;
  city: string;
  activeMatchCount: number;
  isOnline: boolean;
  onToggleOnline: () => void;
  mode: ConnectionMode;
  socketConnected: boolean;
  onLogout: () => void;
  onSwitchMode?: (targetMode: ActiveMode) => void;
  switchingMode?: boolean;
}

const DESKTOP_TABS: { id: NavTab; label: string }[] = [
  { id: "radar", label: "CITY RADAR" },
  { id: "matches", label: "MATCHES" },
  { id: "leaderboard", label: "LEADERBOARD" },
  { id: "watchers", label: "WATCHERS" },
  { id: "history", label: "HISTORY" },
];

const MOBILE_FIGHTER_TABS: { id: NavTab; label: string; icon: typeof Crosshair }[] = [
  { id: "radar", label: "RADAR", icon: Crosshair },
  { id: "matches", label: "MATCHES", icon: Swords },
  { id: "leaderboard", label: "LEADERBOARD", icon: Trophy },
  { id: "watchers", label: "APPLY", icon: Glasses },
  { id: "profile", label: "PROFILE", icon: User },
];

const MOBILE_WATCHER_TABS: { id: NavTab; label: string; icon: typeof Crosshair }[] = [
  { id: "watchers", label: "DISPATCH", icon: Glasses },
  { id: "leaderboard", label: "LEADERBOARD", icon: Trophy },
  { id: "profile", label: "PROFILE", icon: User },
];

function SparEmblem({ className = "w-10 h-10" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      className={className}
      aria-hidden="true"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* Skull */}
      <path
        d="M17 26C17 16 23.5 9 32 9C40.5 9 47 16 47 26C47 32 43.5 36.5 40 38.5V43H24V38.5C20.5 36.5 17 32 17 26Z"
        fill="#FFFDF5"
        stroke="#000"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <ellipse cx="26" cy="26" rx="4.2" ry="5" fill="#000" />
      <ellipse cx="38" cy="26" rx="4.2" ry="5" fill="#000" />
      <path d="M32 30L29.5 34.5H34.5L32 30Z" fill="#000" />
      <path d="M28 39V43M32 39V43M36 39V43" stroke="#000" strokeWidth="2.5" />
      {/* Left Boxing Glove */}
      <path
        d="M10 43C8 37 13 31 19 33C23 34.5 26 39 24 46L17 51L10 43Z"
        fill="#FF3366"
        stroke="#000"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <rect
        x="15"
        y="46"
        width="10"
        height="7"
        rx="2"
        transform="rotate(-15 15 46)"
        fill="#FFE600"
        stroke="#000"
        strokeWidth="2.8"
      />
      {/* Right Boxing Glove */}
      <path
        d="M54 43C56 37 51 31 45 33C41 34.5 38 39 40 46L47 51L54 43Z"
        fill="#FF3366"
        stroke="#000"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <rect
        x="39"
        y="44"
        width="10"
        height="7"
        rx="2"
        transform="rotate(15 39 44)"
        fill="#FFE600"
        stroke="#000"
        strokeWidth="2.8"
      />
    </svg>
  );
}

export function Navbar({
  activeTab,
  onSelectTab,
  currentUser,
  city,
  activeMatchCount,
  isOnline,
  onToggleOnline,
  mode,
  socketConnected,
  onLogout,
  onSwitchMode,
  switchingMode = false,
}: NavbarProps) {
  const isWatcherAccount = currentUser.accountTag === "WATCHER";
  const isInWatcherMode = currentUser.activeMode === "WATCHER";
  const currentMode = currentUser.activeMode ?? currentUser.accountTag ?? "FIGHTER";
  const visibleDesktopTabs = isInWatcherMode
    ? [
        { id: "watchers" as NavTab, label: "DISPATCH HQ" },
        { id: "leaderboard" as NavTab, label: "LEADERBOARD" },
        { id: "history" as NavTab, label: "HISTORY" },
      ]
    : DESKTOP_TABS.filter((t) => !(isWatcherAccount && t.id === "watchers")).map((t) =>
        t.id === "watchers" ? { ...t, label: "BECOME WATCHER" } : t
      );
  const visibleMobileTabs = isInWatcherMode
    ? MOBILE_WATCHER_TABS
    : isWatcherAccount
      ? MOBILE_FIGHTER_TABS.filter((t) => t.id !== "watchers")
      : MOBILE_FIGHTER_TABS;
  return (
    <>
      {/* Desktop Top Navbar */}
      <header className="hidden lg:flex relative z-30 h-[72px] w-full bg-[#FF3366] border-b-[4px] border-black select-none shrink-0 items-stretch justify-between overflow-hidden">
        {/* Left Electric Yellow Slashed Brand Block */}
        <button
          type="button"
          onClick={() => onSelectTab("radar")}
          className="spar-logo-slash relative flex items-center gap-3 bg-[#FFE600] pl-5 pr-12 border-r-[5px] border-black text-left cursor-pointer shrink-0 hover:bg-[#ffed33] transition-colors"
        >
          <SparEmblem className="w-11 h-11 shrink-0 drop-shadow-[2px_2px_0px_#000]" />
          <div className="leading-none">
            <div className="font-display text-[32px] font-bold italic tracking-tight text-[#FF3366] [text-shadow:2.5px_2.5px_0px_#000] leading-[0.9]">
              SPAR
            </div>
            <div className="font-display text-[10px] font-bold tracking-[0.08em] text-black mt-0.5 whitespace-nowrap">
              // STREET MATCHMAKING
            </div>
          </div>
          {/* Crisp diagonal black divider overlay */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-[-12px] right-[-10px] bottom-[-12px] w-[5px] bg-black rotate-[11deg]"
          />
        </button>

        {/* Center Nav Pill Buttons */}
        <nav
          aria-label="Primary"
          className="flex items-center gap-2.5 xl:gap-3 px-3 overflow-x-auto"
        >
          {visibleDesktopTabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectTab(tab.id)}
                className={[
                  "comic-btn relative cursor-pointer font-display font-bold uppercase tracking-[0.04em] text-[13px] xl:text-[14px] px-3.5 xl:px-4 py-1.5 whitespace-nowrap",
                  isActive
                    ? "bg-[#FFE600] text-black"
                    : "bg-[#00F0FF] text-black hover:bg-[#7ef7ff]",
                ].join(" ")}
              >
                {tab.label}
                {tab.id === "matches" && activeMatchCount > 0 && (
                  <span className="ml-1.5 inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 text-[10px] font-bold bg-[#FF3366] text-white border-2 border-black leading-none">
                    {activeMatchCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Right Call Sign & Online Status Badge */}
        <div className="flex items-center pr-5 pl-2 gap-2.5 shrink-0">
          {isWatcherAccount && onSwitchMode && (
            <div className="flex items-center bg-[#12132A] border-[3px] border-black shadow-[3px_3px_0px_#000] p-0.5 gap-0.5">
              {(["WATCHER", "FIGHTER", "USER"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  disabled={switchingMode || currentMode === m}
                  onClick={() => onSwitchMode(m)}
                  className={[
                    "cursor-pointer disabled:cursor-default px-2 py-1 font-display text-[10px] font-bold uppercase tracking-[0.04em] transition-colors whitespace-nowrap",
                    currentMode === m
                      ? "bg-[#FFE600] text-black"
                      : "bg-transparent text-[#FFFDF5] hover:bg-[#00F0FF] hover:text-black",
                  ].join(" ")}
                >
                  {m}
                </button>
              ))}
            </div>
          )}

          {!isWatcherAccount && currentUser.accountTag === "FIGHTER" && onSwitchMode && (
            <button
              type="button"
              disabled={switchingMode}
              onClick={() => onSwitchMode("USER")}
              className="comic-btn cursor-pointer disabled:opacity-60 bg-[#FFFDF5] hover:bg-[#00F0FF] px-3 py-2 font-display text-[11px] font-bold uppercase tracking-[0.04em] flex items-center gap-1.5 whitespace-nowrap"
            >
              <ArrowLeftRight className="w-4 h-4" strokeWidth={2.6} />
              {switchingMode ? "SWITCHING…" : "SWITCH TO USER MODE"}
            </button>
          )}
          <button
            type="button"
            onClick={onToggleOnline}
            title={
              mode === "demo"
                ? "Running in offline demo mode"
                : socketConnected
                  ? "Socket.IO connected — click to toggle radar"
                  : "Socket disconnected — click to reconnect"
            }
            className={[
              "comic-btn cursor-pointer px-3.5 py-1.5 text-left leading-tight",
              isOnline && (mode === "demo" || socketConnected)
                ? "bg-[#4ADE80]"
                : "bg-[#FFFDF5]",
            ].join(" ")}
          >
            <div className="font-display text-[13px] font-bold tracking-[0.04em] text-black uppercase whitespace-nowrap">
              CALL SIGN: {currentUser.callSign}
            </div>
            <div className="flex items-center gap-1.5 font-display text-[10px] font-bold uppercase tracking-[0.06em] text-black/85">
              <span
                className={[
                  "inline-block w-2 h-2 rounded-full border border-black",
                  mode === "demo"
                    ? "bg-[#FFE600]"
                    : isOnline && socketConnected
                      ? "bg-[#16a34a] animate-pulse"
                      : "bg-[#FF3366]",
                ].join(" ")}
              />
              {mode === "demo"
                ? "DEMO MODE"
                : isOnline && socketConnected
                  ? "LIVE [1V1]"
                  : isOnline
                    ? "CONNECTING…"
                    : "RADAR PAUSED"}
            </div>
          </button>

          <button
            type="button"
            onClick={() => onSelectTab("profile")}
            aria-label="Open fighter profile"
            title="Profile & Connection"
            className={[
              "comic-btn cursor-pointer w-10 h-10 flex items-center justify-center",
              activeTab === "profile" ? "bg-[#FFE600]" : "bg-[#FFFDF5]",
            ].join(" ")}
          >
            <Shield className="w-5 h-5 text-black" strokeWidth={2.5} />
          </button>

          <button
            type="button"
            onClick={onLogout}
            aria-label={mode === "demo" ? "Sign in to live backend" : "Sign out"}
            title={mode === "demo" ? "Sign in (Live)" : "Log out"}
            className="comic-btn cursor-pointer w-10 h-10 bg-[#FFFDF5] hover:bg-[#FFE600] flex items-center justify-center"
          >
            <LogOut className="w-4 h-4 text-black" strokeWidth={2.6} />
          </button>
        </div>
      </header>

      {/* Mobile Compact Top Header */}
      <header className="flex lg:hidden relative z-30 h-[58px] w-full bg-[#FFE600] border-b-[3px] border-black px-3.5 items-center justify-between shrink-0 select-none">
        <button
          type="button"
          onClick={() => onSelectTab("radar")}
          className="flex items-center gap-2 text-left cursor-pointer"
        >
          <SparEmblem className="w-8 h-8 shrink-0" />
          <div className="leading-none">
            <div className="font-display text-[22px] font-bold italic tracking-tight text-black leading-none">
              SPAR
            </div>
            <div className="font-display text-[9px] font-bold tracking-[0.07em] text-black/85 uppercase mt-0.5">
              // {formatCityDisplay(city)}
            </div>
          </div>
        </button>

        <div className="flex items-center gap-1.5">
          {isWatcherAccount && onSwitchMode && (
            <button
              type="button"
              disabled={switchingMode}
              onClick={() =>
                onSwitchMode(isInWatcherMode ? "FIGHTER" : "WATCHER")
              }
              className="bg-[#00F0FF] border-2 border-black shadow-[2px_2px_0px_#000] px-2 py-1 font-display text-[9px] font-bold uppercase"
            >
              {isInWatcherMode ? "FIGHTER" : "WATCHER"}
            </button>
          )}
          <button
            type="button"
            onClick={() => onSelectTab("matches")}
            aria-label="View match alerts"
            className="relative w-9 h-9 flex items-center justify-center bg-[#FFFDF5] border-2 border-black shadow-[2px_2px_0px_#000] active:translate-x-[1px] active:translate-y-[1px]"
          >
            <Bell className="w-4 h-4 text-black" strokeWidth={2.5} />
            {activeMatchCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 min-w-[16px] h-[16px] px-1 bg-[#FF3366] text-white font-display text-[9px] font-bold border-2 border-black flex items-center justify-center leading-none">
                {activeMatchCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => onSelectTab("profile")}
            aria-label="Open profile"
            className="w-9 h-9 flex items-center justify-center bg-[#FFFDF5] border-2 border-black shadow-[2px_2px_0px_#000] active:translate-x-[1px] active:translate-y-[1px]"
          >
            <User className="w-4 h-4 text-black" strokeWidth={2.5} />
          </button>
        </div>
      </header>

      {/* Mobile Fixed Bottom Navigation Bar */}
      <nav
        aria-label="Mobile"
        className="flex lg:hidden fixed bottom-0 left-0 right-0 z-40 h-[62px] bg-[#FFFDF5] border-t-[3px] border-black items-stretch justify-around px-1 pb-[env(safe-area-inset-bottom)]"
      >
        {visibleMobileTabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTab(tab.id)}
              className={[
                "relative flex-1 flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-colors",
                isActive ? "bg-[#FFE600] text-black" : "bg-[#FFFDF5] text-black/80 hover:bg-[#f4f0e0]",
              ].join(" ")}
            >
              {isActive && (
                <span className="absolute top-0 left-0 right-0 h-[3px] bg-black" />
              )}
              <div className="relative">
                <Icon className="w-5 h-5" strokeWidth={2.4} />
                {tab.id === "matches" && activeMatchCount > 0 && (
                  <span className="absolute -top-1.5 -right-2 min-w-[14px] h-[14px] px-0.5 bg-[#FF3366] text-white font-display text-[8px] font-bold border border-black flex items-center justify-center leading-none">
                    {activeMatchCount}
                  </span>
                )}
              </div>
              <span className="font-display text-[9px] font-bold tracking-[0.04em] uppercase">
                {tab.label}
              </span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
