import { Check, ShieldCheck, Swords, X, XCircle } from "lucide-react";
import type { MatchSummary } from "../types";
import { cmToFeetInches, kgToLbs } from "../utils/formatters";

interface MatchFlowModalProps {
  match: MatchSummary;
  onAccept: (matchId: string) => void;
  onConfirm: (matchId: string) => void;
  onCancel: (matchId: string) => void;
  onDismiss: () => void;
}

/**
 * Interactive neo-brutalist modal handling:
 *  - `match:incoming` (CHALLENGED as Fighter B -> Accept or Decline)
 *  - `match:revealed` (AGREED -> Private face & real name unlocked -> Confirm or Cancel)
 */
export function MatchFlowModal({
  match,
  onAccept,
  onConfirm,
  onCancel,
  onDismiss,
}: MatchFlowModalProps) {
  const isIncoming = match.status === "CHALLENGED" && match.role === "FIGHTER_B";
  const isRevealed = match.status === "AGREED" && Boolean(match.revealedOpponent);

  if (!isIncoming && !isRevealed) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 bg-[#12132A]/75 backdrop-blur-[2px] flex items-center justify-center p-4"
    >
      <div className="relative w-full max-w-[440px]">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[#FF3366] border-[3px] border-black shadow-[6px_6px_0px_#000] translate-x-2 translate-y-2 rotate-[1.5deg]"
        />

        <div className="relative z-10 comic-halftone border-[3px] border-black shadow-[6px_6px_0px_#000] p-5 flex flex-col gap-4">
          <div className="flex items-start justify-between gap-2">
            <div className="inline-block -rotate-1 bg-[#FF3366] border-[3px] border-black shadow-[3px_3px_0px_#000] px-3 py-1">
              <span className="font-display text-[13px] font-bold uppercase tracking-[0.05em] text-[#FFE600] [text-shadow:1.5px_1.5px_0px_#000] flex items-center gap-1.5">
                {isIncoming ? (
                  <>
                    <Swords className="w-4 h-4 text-[#FFE600]" />
                    INCOMING CHALLENGE!
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4 text-[#FFE600]" />
                    MUTUAL REVEAL UNLOCKED
                  </>
                )}
              </span>
            </div>

            <button
              type="button"
              onClick={onDismiss}
              aria-label="Minimize match modal"
              className="comic-btn cursor-pointer w-8 h-8 bg-[#FFFDF5] flex items-center justify-center hover:bg-[#FFE600]"
            >
              <X className="w-4 h-4" strokeWidth={3} />
            </button>
          </div>

          {isIncoming && (
            <>
              <div className="flex items-center gap-3.5 bg-white border-[2.5px] border-black p-3 shadow-[3px_3px_0px_#000]">
                <img
                  src={match.opponent.avatarUrl}
                  alt={match.opponent.callSign}
                  className="w-20 h-24 object-cover border-[2.5px] border-black bg-[#12132A] shrink-0"
                />
                <div className="min-w-0">
                  <div className="font-display text-[10px] font-bold uppercase text-black/70">
                    CHALLENGER
                  </div>
                  <div className="font-display text-[26px] font-bold uppercase leading-tight truncate">
                    {match.opponent.callSign}
                  </div>
                  <div className="font-display text-[11px] font-bold uppercase text-black/80 mt-0.5">
                    {match.opponent.fightingStyle}
                  </div>
                  <div className="font-display text-[12px] font-bold uppercase mt-1">
                    {match.opponent.wins}W - {match.opponent.losses}L • RANK{" "}
                    {match.opponent.rank}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => onCancel(match.matchId)}
                  className="comic-btn cursor-pointer bg-[#FFFDF5] hover:bg-[#FF3366] hover:text-white py-2.5 font-display text-[14px] font-bold uppercase flex items-center justify-center gap-1.5"
                >
                  <XCircle className="w-4 h-4" strokeWidth={2.6} />
                  DECLINE
                </button>
                <button
                  type="button"
                  onClick={() => onAccept(match.matchId)}
                  className="comic-btn cursor-pointer bg-[#FFE600] hover:bg-[#ffed33] py-2.5 font-display text-[14px] font-bold uppercase flex items-center justify-center gap-1.5"
                >
                  <Check className="w-4 h-4" strokeWidth={3} />
                  ACCEPT &amp; REVEAL
                </button>
              </div>
              <div className="text-center font-display text-[10px] font-bold uppercase text-black/75 -mt-2">
                ACCEPTING UNLOCKS BOTH REAL NAMES &amp; VERIFIED PHOTOS
              </div>
            </>
          )}

          {isRevealed && match.revealedOpponent && (
            <>
              <div className="flex items-center gap-3.5 bg-white border-[2.5px] border-black p-3 shadow-[3px_3px_0px_#000]">
                <img
                  src={
                    match.revealedOpponent.verifiedFaceUrl ||
                    match.opponent.avatarUrl
                  }
                  alt={match.revealedOpponent.callSign}
                  className="w-20 h-24 object-cover border-[2.5px] border-black bg-[#12132A] shrink-0"
                />
                <div className="min-w-0">
                  <div className="font-display text-[10px] font-bold uppercase text-[#FF3366]">
                    PRIVATE IDENTITY UNLOCKED
                  </div>
                  <div className="font-display text-[22px] font-bold uppercase leading-tight truncate">
                    {match.revealedOpponent.realName}
                  </div>
                  <div className="font-display text-[12px] font-bold uppercase text-black/80">
                    CALL SIGN: {match.revealedOpponent.callSign}
                  </div>
                  <div className="font-display text-[11px] font-bold uppercase mt-1">
                    {cmToFeetInches(match.revealedOpponent.heightCm)} (
                    {match.revealedOpponent.heightCm} cm) •{" "}
                    {kgToLbs(match.revealedOpponent.weightKg)} LBS (
                    {match.revealedOpponent.weightKg} kg)
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => onCancel(match.matchId)}
                  className="comic-btn cursor-pointer bg-[#FFFDF5] hover:bg-[#FF3366] hover:text-white py-2.5 font-display text-[14px] font-bold uppercase flex items-center justify-center gap-1.5"
                >
                  <XCircle className="w-4 h-4" strokeWidth={2.6} />
                  CANCEL
                </button>
                <button
                  type="button"
                  onClick={() => onConfirm(match.matchId)}
                  className="comic-btn cursor-pointer bg-[#4ADE80] hover:bg-[#22c55e] py-2.5 font-display text-[14px] font-bold uppercase flex items-center justify-center gap-1.5"
                >
                  <Check className="w-4 h-4" strokeWidth={3} />
                  CONFIRM BOUT
                </button>
              </div>
              <div className="text-center font-display text-[10px] font-bold uppercase text-black/75 -mt-2">
                ONCE BOTH CONFIRM, A WATCHER IS DISPATCHED
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
