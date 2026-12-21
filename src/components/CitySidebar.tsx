import { Glasses, Radio, Users } from "lucide-react";
import type { CityStatus, LeaderboardEntry } from "../types";
import { formatCityDisplay, formatNumber, getRankTier } from "../utils/formatters";

interface CitySidebarProps {
  cityStatus: CityStatus;
  leaderboard: LeaderboardEntry[];
  selectedUserId?: string | null;
  onSelectFighter?: (userId: string) => void;
  onViewAllLeaderboard?: () => void;
}

export function CitySidebar({
  cityStatus,
  leaderboard,
  selectedUserId,
  onSelectFighter,
  onViewAllLeaderboard,
}: CitySidebarProps) {
  const topEntries = leaderboard.slice(0, 4);

  return (
    <aside
      aria-label="City status and leaderboard"
      className="hidden lg:flex flex-col w-[264px] xl:w-[278px] max-h-[calc(100%-24px)] comic-panel-lg p-3 gap-3.5 overflow-y-auto spar-scroll bg-[#FFFDF5]"
    >
      {/* City Status Section */}
      <section>
        <h2 className="font-display text-[13px] font-bold tracking-[0.04em] uppercase text-black mb-2 border-b-[2.5px] border-black pb-1">
          CITY STATUS // {formatCityDisplay(cityStatus.city)}
        </h2>

        <div className="flex flex-col gap-2.5">
          {/* Fighters Online */}
          <div className="bg-[#FFE600] border-[3px] border-black shadow-[3px_3px_0px_#000] px-3 py-2 flex items-center gap-3">
            <div className="w-9 h-9 flex items-center justify-center shrink-0">
              <Users className="w-7 h-7 text-black" strokeWidth={2.5} />
            </div>
            <div className="leading-none">
              <div className="font-display text-[30px] font-bold text-black leading-[0.95]">
                {formatNumber(cityStatus.fightersOnline)}
              </div>
              <div className="font-display text-[10px] font-bold uppercase tracking-[0.06em] text-black mt-0.5">
                FIGHTERS ONLINE
              </div>
            </div>
          </div>

          {/* Live Spars */}
          <div className="bg-[#00F0FF] border-[3px] border-black shadow-[3px_3px_0px_#000] px-3 py-2 flex items-center gap-3">
            <div className="w-9 h-9 flex items-center justify-center shrink-0">
              <Radio className="w-7 h-7 text-black" strokeWidth={2.5} />
            </div>
            <div className="leading-none">
              <div className="font-display text-[30px] font-bold text-black leading-[0.95]">
                {formatNumber(cityStatus.liveSpars)}
              </div>
              <div className="font-display text-[10px] font-bold uppercase tracking-[0.06em] text-black mt-0.5">
                LIVE SPARS
              </div>
            </div>
          </div>

          {/* Watchers Dispatched */}
          <div className="bg-[#FF3366] border-[3px] border-black shadow-[3px_3px_0px_#000] px-3 py-2 flex items-center gap-3">
            <div className="w-9 h-9 flex items-center justify-center shrink-0">
              <Glasses className="w-7 h-7 text-black" strokeWidth={2.5} />
            </div>
            <div className="leading-none">
              <div className="font-display text-[30px] font-bold text-black leading-[0.95]">
                {formatNumber(cityStatus.watchersDispatched)}
              </div>
              <div className="font-display text-[10px] font-bold uppercase tracking-[0.06em] text-black mt-0.5">
                WATCHERS DISPATCHED
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* City Leaderboard Section */}
      <section className="flex flex-col gap-2">
        <div className="flex items-center justify-between border-b-[2.5px] border-black pb-1">
          <h2 className="font-display text-[13px] font-bold tracking-[0.04em] uppercase text-black">
            CITY LEADERBOARD
          </h2>
          {onViewAllLeaderboard && (
            <button
              type="button"
              onClick={onViewAllLeaderboard}
              className="font-display text-[10px] font-bold uppercase tracking-[0.04em] text-[#FF3366] hover:underline cursor-pointer"
            >
              VIEW ALL →
            </button>
          )}
        </div>

        <ul className="flex flex-col gap-2">
          {topEntries.length === 0 && (
            <li className="border-[2.5px] border-black bg-[#FFFDF5] px-3 py-2.5 font-display text-[11px] font-bold uppercase text-black/70 text-center">
              NO RANKED FIGHTERS YET
            </li>
          )}
          {topEntries.map((entry, idx) => {
            const tier = getRankTier(entry.rank);
            const isSelected = selectedUserId === entry._id;
            return (
              <li key={entry._id}>
                <button
                  type="button"
                  onClick={() => onSelectFighter?.(entry._id)}
                  className={[
                    "w-full text-left border-[2.5px] border-black shadow-[3px_3px_0px_#000] px-2.5 py-1.5 flex items-center gap-2 cursor-pointer transition-transform active:translate-x-[1px] active:translate-y-[1px]",
                    isSelected
                      ? "bg-[#FFE600]"
                      : "bg-[#FFFDF5] hover:bg-[#fff6bf]",
                  ].join(" ")}
                >
                  <span className="font-display text-[15px] font-bold text-black w-6 shrink-0">
                    #{idx + 1}
                  </span>
                  <img
                    src={entry.avatarUrl}
                    alt={entry.callSign}
                    className="w-8 h-9 object-cover border-2 border-black bg-[#12132A] shrink-0"
                  />
                  <div className="min-w-0 flex-1 leading-tight">
                    <div className="font-display text-[13px] font-bold text-black truncate uppercase">
                      {entry.callSign}
                    </div>
                    <div className="font-display text-[10px] font-bold text-black/75">
                      {entry.wins}W-{entry.losses}L
                    </div>
                  </div>
                  <span
                    className={[
                      "font-display text-[9px] font-bold uppercase tracking-[0.04em] px-1.5 py-0.5 border-2 border-black shrink-0 whitespace-nowrap",
                      tier.badgeBg,
                      tier.badgeText,
                    ].join(" ")}
                  >
                    {tier.label}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>
    </aside>
  );
}
