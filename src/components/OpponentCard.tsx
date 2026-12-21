import { Check, X, Zap } from "lucide-react";
import type { PublicFighterCard } from "../types";
import {
  cmToFeetInches,
  formatNumber,
  getRankTier,
  getWeightClass,
  getWinRate,
  kgToLbs,
} from "../utils/formatters";

interface OpponentCardProps {
  fighter: PublicFighterCard;
  onClose: () => void;
  onChallenge: (fighter: PublicFighterCard) => void;
  isChallenged?: boolean;
}

/**
 * Selected Opponent Card — strictly renders PUBLIC fields only.
 * Private identity fields (realName, verifiedFaceUrl, exactCoords) are NEVER shown here.
 */
export function OpponentCard({
  fighter,
  onClose,
  onChallenge,
  isChallenged = false,
}: OpponentCardProps) {
  const rankTier = getRankTier(fighter.rank);
  const weightLbs = kgToLbs(fighter.weightKg);
  const weightClass = getWeightClass(fighter.weightKg);
  const heightDisplay = cmToFeetInches(fighter.heightCm);
  const winRate = getWinRate(fighter.wins, fighter.losses);

  return (
    <>
      {/* Desktop Angled Comic-Style Floating Card */}
      <div className="hidden lg:block relative w-[435px] xl:w-[465px] -rotate-[1deg] select-none">
        {/* Stacked hot-pink comic backing panel */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[#FF3366] border-[3px] border-black shadow-[6px_6px_0px_#000] translate-x-2 translate-y-2 rotate-[2deg]"
        />

        {/* Tilted Header Banner Tab */}
        <div className="relative z-20 -mb-3.5 ml-3 flex items-center justify-between pr-1">
          <div className="inline-block -rotate-[2deg] bg-[#FF3366] border-[3px] border-black shadow-[3px_3px_0px_#000] px-3.5 py-1">
            <span className="font-display text-[14px] font-bold italic uppercase tracking-[0.04em] text-[#FFE600] [text-shadow:1.5px_1.5px_0px_#000]">
              FIGHTER DETECTED // CHALLENGE?
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close opponent card"
            className="comic-btn cursor-pointer w-8 h-8 bg-[#FFFDF5] hover:bg-[#FFE600] flex items-center justify-center"
          >
            <X className="w-4 h-4 text-black" strokeWidth={3} />
          </button>
        </div>

        {/* Main Cream Comic Card */}
        <div className="relative z-10 comic-halftone border-[3px] border-black shadow-[6px_6px_0px_#000] p-4 pt-6 flex flex-col gap-3">
          {/* Fighter Identity Row */}
          <div className="flex gap-3.5 items-stretch">
            {/* Avatar Frame with coral offset backing */}
            <div className="relative shrink-0">
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-[#FF3366] border-[2.5px] border-black translate-x-1 translate-y-1"
              />
              <img
                src={fighter.avatarUrl}
                alt={fighter.callSign}
                className="relative z-10 w-[108px] h-[126px] object-cover border-[3px] border-black bg-[#12132A]"
              />
            </div>

            {/* Public Stats */}
            <div className="min-w-0 flex-1 flex flex-col justify-between">
              <div>
                <div className="font-display text-[11px] font-bold uppercase tracking-[0.06em] text-black/80">
                  CALL SIGN:
                  {typeof fighter.distanceKm === "number" && (
                    <span className="ml-2 inline-block bg-[#00F0FF] border-[1.5px] border-black px-1.5 py-0 text-[9px] text-black">
                      {fighter.distanceKm.toFixed(1)} KM AWAY
                    </span>
                  )}
                </div>
                <div className="font-display text-[32px] font-bold uppercase tracking-tight text-black leading-[0.95] truncate">
                  {fighter.callSign}
                </div>
              </div>

              <div className="border-t-[2px] border-black/80 pt-1.5 font-display text-[12px] font-bold text-black uppercase leading-snug">
                <div>
                  HT: {heightDisplay} ({fighter.heightCm} cm) | WT: {weightLbs} lbs (
                  {fighter.weightKg} kg)
                </div>
                <div className="mt-0.5 truncate">
                  STYLE: <span className="font-semibold">{fighter.fightingStyle}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 border-t-[2px] border-black/80 pt-1.5 font-display leading-tight">
                <div>
                  <div className="text-[10px] font-bold uppercase text-black/75">
                    RANK:
                  </div>
                  <div className="text-[13px] font-bold uppercase text-black">
                    {rankTier.label} ({formatNumber(fighter.xp)} XP)
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-bold uppercase text-black/75">
                    RECORD:
                  </div>
                  <div className="text-[13px] font-bold uppercase text-black">
                    {fighter.wins}W - {fighter.losses}L ({winRate}% WIN)
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Primary Challenge Action Button */}
          <button
            type="button"
            disabled={isChallenged}
            onClick={() => onChallenge(fighter)}
            className={[
              "comic-btn w-full py-2.5 px-4 flex items-center justify-center gap-2 font-display text-[18px] font-bold uppercase tracking-[0.05em] text-black",
              isChallenged
                ? "bg-[#4ADE80] cursor-default"
                : "bg-[#FFE600] hover:bg-[#ffed33] cursor-pointer",
            ].join(" ")}
          >
            {isChallenged ? (
              <>
                <Check className="w-5 h-5" strokeWidth={3} />
                CHALLENGE SENT
              </>
            ) : (
              <>
                <Zap className="w-5 h-5 fill-black" strokeWidth={2.5} />
                CHALLENGE OPPONENT
                <Zap className="w-5 h-5 fill-black" strokeWidth={2.5} />
              </>
            )}
          </button>

          {/* Privacy & Watcher Assurance Footer */}
          <div className="text-center font-display text-[10px] font-bold uppercase tracking-[0.06em] text-black/80 -mt-1">
            MUTUAL REVEAL ON ACCEPT • WATCHER ASSIGNED
          </div>
        </div>
      </div>

      {/* Mobile Bottom Sheet Card (matches screenshot phone frame) */}
      <div className="lg:hidden relative w-full bg-[#FFFDF5] border-t-[3px] border-black shadow-[0_-4px_0px_#000] px-3.5 pt-3 pb-3 comic-halftone-subtle">
        <div className="flex gap-3 items-start">
          {/* Avatar */}
          <div className="relative shrink-0">
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-[#FF3366] border-2 border-black translate-x-1 translate-y-1"
            />
            <img
              src={fighter.avatarUrl}
              alt={fighter.callSign}
              className="relative z-10 w-[82px] h-[104px] object-cover border-[2.5px] border-black bg-[#12132A]"
            />
          </div>

          {/* Info */}
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="font-display text-[10px] font-bold uppercase tracking-[0.06em] text-black/75 leading-none">
                  CALL SIGN:
                </div>
                <div className="font-display text-[24px] font-bold uppercase text-black leading-tight truncate">
                  {fighter.callSign}
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close opponent card"
                className="w-7 h-7 bg-[#e5e7eb] border-2 border-black flex items-center justify-center shrink-0 active:bg-[#FFE600]"
              >
                <X className="w-4 h-4 text-black" strokeWidth={3} />
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5 mt-1.5">
              <span className="font-display text-[10px] font-bold uppercase bg-white border-2 border-black px-1.5 py-0.5">
                {heightDisplay} • {weightLbs} lbs
              </span>
              <span className="font-display text-[10px] font-bold uppercase bg-white border-2 border-black px-1.5 py-0.5">
                {weightClass}
              </span>
              <span
                className={[
                  "font-display text-[10px] font-bold uppercase border-2 border-black px-1.5 py-0.5",
                  rankTier.badgeBg,
                  rankTier.badgeText,
                ].join(" ")}
              >
                RANK: {rankTier.label}
              </span>
              <span className="font-display text-[10px] font-bold uppercase bg-white border-2 border-black px-1.5 py-0.5">
                {fighter.wins}W - {fighter.losses}L ({winRate}%)
              </span>
              {typeof fighter.distanceKm === "number" && (
                <span className="font-display text-[10px] font-bold uppercase bg-[#00F0FF] border-2 border-black px-1.5 py-0.5">
                  {fighter.distanceKm.toFixed(1)} KM
                </span>
              )}
            </div>

            <div className="font-display text-[11px] font-bold uppercase text-black mt-1.5 truncate">
              STYLE: {fighter.fightingStyle} • {formatNumber(fighter.xp)} XP
            </div>
          </div>
        </div>

        <button
          type="button"
          disabled={isChallenged}
          onClick={() => onChallenge(fighter)}
          className={[
            "comic-btn w-full mt-3 py-2.5 px-4 flex items-center justify-center gap-2 font-display text-[16px] font-bold uppercase tracking-[0.05em] text-black",
            isChallenged
              ? "bg-[#4ADE80] cursor-default"
              : "bg-[#FFE600] active:bg-[#ffed33] cursor-pointer",
          ].join(" ")}
        >
          {isChallenged ? (
            <>
              <Check className="w-5 h-5" strokeWidth={3} />
              CHALLENGE SENT
            </>
          ) : (
            <>
              <Zap className="w-4 h-4 fill-black" strokeWidth={2.5} />
              SEND CHALLENGE
            </>
          )}
        </button>

        <div className="text-center font-display text-[9px] font-bold uppercase tracking-[0.06em] text-black/80 mt-1.5">
          MUTUAL REVEAL • WATCHER DISPATCHED
        </div>
      </div>
    </>
  );
}
