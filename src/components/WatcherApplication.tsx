import { useState, type FormEvent } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  CheckSquare,
  Glasses,
  Lock,
  Send,
  Shield,
  Square,
  Swords,
  XCircle,
} from "lucide-react";
import {
  MIN_WATCHER_RANK,
  type CityStatus,
  type ConnectionMode,
  type PublicFighterCard,
} from "../types";
import { formatCityDisplay } from "../utils/formatters";

interface WatcherApplicationProps {
  currentUser: PublicFighterCard;
  cityStatus: CityStatus;
  mode: ConnectionMode;
  onSubmitApplication: (payload: {
    experience: string;
    reason: string;
    agreedToRules: boolean;
  }) => Promise<void>;
}

/**
 * Rank-gated Watcher Application view.
 * Visible ONLY when `accountTag === "FIGHTER"` and `activeMode === "FIGHTER"`.
 * On approval, the backend permanently switches accountTag & activeMode to "WATCHER".
 */
export function WatcherApplication({
  currentUser,
  cityStatus,
  mode,
  onSubmitApplication,
}: WatcherApplicationProps) {
  const [experience, setExperience] = useState("");
  const [reason, setReason] = useState("");
  const [agreedToRules, setAgreedToRules] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const meetsRank = currentUser.rank >= MIN_WATCHER_RANK;
  const ranksRemaining = Math.max(0, MIN_WATCHER_RANK - currentUser.rank);
  const progressPct = Math.min(100, Math.round((currentUser.rank / MIN_WATCHER_RANK) * 100));

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!meetsRank) {
      setError(`Minimum rank ${MIN_WATCHER_RANK} required (${ranksRemaining} remaining).`);
      return;
    }
    if (!experience.trim()) {
      setError("Please describe your officiating, martial arts, or safety experience.");
      return;
    }
    if (!reason.trim()) {
      setError("Please explain why you want to become a neutral Watcher.");
      return;
    }
    if (!agreedToRules) {
      setError("You must agree to the Fighter vs. Watcher neutrality & safety rules.");
      return;
    }

    setSubmitting(true);
    try {
      await onSubmitApplication({
        experience: experience.trim(),
        reason: reason.trim(),
        agreedToRules: true,
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not submit Watcher application."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="w-full h-full overflow-y-auto spar-scroll p-4 pb-24 lg:p-6 lg:pb-8">
      <div className="max-w-5xl mx-auto flex flex-col gap-5">
        {/* Header */}
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 bg-[#FF3366] text-[#FFE600] border-[3px] border-black shadow-[3px_3px_0px_#000] px-2.5 py-0.5 font-display text-[11px] font-bold uppercase tracking-[0.06em] -rotate-1 mb-1">
              <Lock className="w-3.5 h-3.5" strokeWidth={2.8} />
              RANK-GATED GRADUATION • PERMANENT SWITCH
            </div>
            <h1 className="font-display text-[30px] lg:text-[36px] font-bold uppercase text-[#FFFDF5] [text-shadow:3px_3px_0px_#000] leading-none">
              BECOME A WATCHER
            </h1>
          </div>

          <span
            className={[
              "border-[3px] border-black shadow-[3px_3px_0px_#000] px-3 py-1.5 font-display text-[12px] font-bold uppercase",
              meetsRank ? "bg-[#4ADE80] text-black" : "bg-[#FF3366] text-white",
            ].join(" ")}
          >
            {meetsRank
              ? `RANK ${currentUser.rank} / ${MIN_WATCHER_RANK} • ELIGIBLE`
              : `LOCKED • NEED ${ranksRemaining} MORE RANK`}
          </span>
        </div>

        {/* Rank Gate Progress Card */}
        <div className="comic-panel-lg p-4 bg-[#FFFDF5] flex flex-col gap-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 font-display text-[13px] font-bold uppercase">
            <span>
              RANK PROGRESS: {currentUser.rank} / {MIN_WATCHER_RANK}
            </span>
            <span className={meetsRank ? "text-[#16a34a]" : "text-[#FF3366]"}>
              {meetsRank
                ? "UNLOCKED — READY TO GRADUATE"
                : `${ranksRemaining} RANK${ranksRemaining === 1 ? "" : "S"} REMAINING`}
            </span>
          </div>
          <div className="w-full h-4 bg-white border-[2.5px] border-black overflow-hidden">
            <div
              className={meetsRank ? "h-full bg-[#4ADE80]" : "h-full bg-[#FFE600]"}
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <div className="font-display text-[10px] font-bold uppercase text-black/70">
            {cityStatus.watchersDispatched} WATCHERS DISPATCHED IN{" "}
            {formatCityDisplay(cityStatus.city)} • +30 XP PER BOUT OFFICIATED
          </div>
        </div>

        {/* Fighter vs. Watcher Rules */}
        <section className="grid gap-4 md:grid-cols-2">
          <div className="comic-panel-lg p-4 bg-[#FFFDF5] flex flex-col gap-2.5">
            <div className="flex items-center gap-2 border-b-[3px] border-black pb-2">
              <div className="w-8 h-8 bg-[#FFE600] border-2 border-black flex items-center justify-center">
                <Swords className="w-4 h-4" strokeWidth={2.6} />
              </div>
              <h2 className="font-display text-[18px] font-bold uppercase">
                FIGHTER ACCOUNT
              </h2>
            </div>
            <ul className="flex flex-col gap-2 font-sans text-sm font-medium text-black/90">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#16a34a] shrink-0 mt-0.5" />
                <span>Appear on the 10 km fuzzed GPS radar (~400m privacy offset).</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#16a34a] shrink-0 mt-0.5" />
                <span>Toggle freely between FIGHTER mode and watch-only USER mode.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#16a34a] shrink-0 mt-0.5" />
                <span>Climb rank to unlock Watcher eligibility (Rank {MIN_WATCHER_RANK}+).</span>
              </li>
              <li className="flex items-start gap-2">
                <XCircle className="w-4 h-4 text-[#FF3366] shrink-0 mt-0.5" />
                <span>Cannot claim dispatches, start bouts, or live stream.</span>
              </li>
            </ul>
          </div>

          <div className="comic-panel-lg p-4 bg-[#FFFDF5] flex flex-col gap-2.5">
            <div className="flex items-center gap-2 border-b-[3px] border-black pb-2">
              <div className="w-8 h-8 bg-[#00F0FF] border-2 border-black flex items-center justify-center">
                <Glasses className="w-4 h-4" strokeWidth={2.6} />
              </div>
              <h2 className="font-display text-[18px] font-bold uppercase">
                WATCHER ACCOUNT
              </h2>
            </div>
            <ul className="flex flex-col gap-2 font-sans text-sm font-medium text-black/90">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#16a34a] shrink-0 mt-0.5" />
                <span>Receive proximity dispatch offers (25s countdown to accept).</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#16a34a] shrink-0 mt-0.5" />
                <span>Verify all 4 checks (Genuine, Identity, No Weapons, Solo 1v1).</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#16a34a] shrink-0 mt-0.5" />
                <span>Exclusive live stream broadcast rights once a bout is LIVE.</span>
              </li>
              <li className="flex items-start gap-2">
                <XCircle className="w-4 h-4 text-[#FF3366] shrink-0 mt-0.5" />
                <span>Permanent switch: Watchers can toggle to USER mode, never back to FIGHTER.</span>
              </li>
            </ul>
          </div>
        </section>

        {/* Application Form */}
        <section className="comic-panel-lg p-5 comic-halftone flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b-[3px] border-black pb-2">
            <h2 className="font-display text-[20px] font-bold uppercase flex items-center gap-2">
              <Shield className="w-5 h-5 text-[#FF3366]" strokeWidth={2.6} />
              WATCHER APPLICATION FORM
            </h2>
            {mode === "demo" && (
              <span className="bg-[#FFE600] border-2 border-black px-2 py-0.5 font-display text-[10px] font-bold uppercase">
                DEMO PREVIEW
              </span>
            )}
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
            {error && (
              <div
                role="alert"
                className="bg-[#FF3366] text-white border-[2.5px] border-black shadow-[3px_3px_0px_#000] px-3 py-2 flex items-start gap-2 font-display text-[11px] font-bold uppercase"
              >
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <label className="flex flex-col gap-1">
              <span className="font-display text-[11px] font-bold uppercase tracking-[0.05em]">
                MARTIAL ARTS / OFFICIATING / SAFETY EXPERIENCE
              </span>
              <textarea
                required
                maxLength={1000}
                rows={3}
                value={experience}
                onChange={(e) => setExperience(e.target.value)}
                disabled={!meetsRank}
                placeholder="Share gyms, sparring supervision, refereeing, or first-aid background..."
                className="bg-white border-[2.5px] border-black px-3 py-2 font-sans text-sm font-medium focus:outline-none focus:bg-[#FFE600]/20 resize-y disabled:opacity-60"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-display text-[11px] font-bold uppercase tracking-[0.05em]">
                WHY DO YOU WANT TO BE A NEUTRAL WATCHER?
              </span>
              <textarea
                required
                maxLength={1000}
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                disabled={!meetsRank}
                placeholder="Explain how you'll keep bouts safe, fair, and strictly verified..."
                className="bg-white border-[2.5px] border-black px-3 py-2 font-sans text-sm font-medium focus:outline-none focus:bg-[#FFE600]/20 resize-y disabled:opacity-60"
              />
            </label>

            <button
              type="button"
              disabled={!meetsRank}
              onClick={() => setAgreedToRules((v) => !v)}
              className={[
                "cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed border-[2.5px] border-black shadow-[3px_3px_0px_#000] px-3.5 py-2.5 flex items-center gap-2.5 text-left font-display text-[12px] font-bold uppercase",
                agreedToRules ? "bg-[#4ADE80]/35" : "bg-white hover:bg-[#fff6bf]",
              ].join(" ")}
            >
              {agreedToRules ? (
                <CheckSquare className="w-5 h-5 shrink-0" strokeWidth={2.6} />
              ) : (
                <Square className="w-5 h-5 shrink-0" strokeWidth={2.6} />
              )}
              <span>
                I agree to permanently become a neutral Watcher and follow all safety rules
              </span>
            </button>

            <button
              type="submit"
              disabled={submitting || !meetsRank}
              className="comic-btn cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed w-full sm:w-auto sm:self-start bg-[#FFE600] hover:bg-[#4ADE80] px-5 py-2.5 font-display text-[14px] font-bold uppercase flex items-center justify-center gap-2"
            >
              <Send className="w-4 h-4" strokeWidth={2.6} />
              {!meetsRank
                ? `LOCKED — NEED ${ranksRemaining} MORE RANK`
                : submitting
                  ? "GRADUATING…"
                  : "APPROVE & GRADUATE TO WATCHER"}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
