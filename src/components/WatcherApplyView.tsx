import { useState, type FormEvent } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  CheckSquare,
  Clock,
  Glasses,
  GraduationCap,
  Lock,
  Send,
  Shield,
  Square,
  Swords,
  XCircle,
} from "lucide-react";
import type {
  CityStatus,
  ConnectionMode,
  PublicFighterCard,
  WatcherApplication,
  WatcherApplicationStatus,
} from "../types";
import { formatCityDisplay, watcherTierLabel } from "../utils/formatters";

interface WatcherApplyViewProps {
  currentUser: PublicFighterCard;
  cityStatus: CityStatus;
  mode: ConnectionMode;
  onSubmitApplication: (payload: {
    experience: string;
    reason: string;
    agreedToRules: boolean;
  }) => Promise<void>;
  onPromoteToWatcher: () => void;
  promoting?: boolean;
}

const APP_STATUS_BADGE: Record<
  WatcherApplicationStatus,
  { label: string; bg: string; text: string }
> = {
  NONE: { label: "NOT APPLIED", bg: "bg-[#E2E8F0]", text: "text-black" },
  PENDING: { label: "UNDER REVIEW", bg: "bg-[#FFE600]", text: "text-black" },
  APPROVED: { label: "APPROVED", bg: "bg-[#4ADE80]", text: "text-black" },
  REJECTED: { label: "REJECTED", bg: "bg-[#FF3366]", text: "text-white" },
};

/**
 * Strictly locked Fighter-facing view for applying to become a Watcher.
 * Exposes NO Watcher duty toggles, GPS dispatch controls, checklists, or stream buttons.
 */
export function WatcherApplyView({
  currentUser,
  cityStatus,
  mode,
  onSubmitApplication,
  onPromoteToWatcher,
  promoting = false,
}: WatcherApplyViewProps) {
  const application: WatcherApplication = currentUser.watcherApplication ?? {
    status: "NONE",
    experience: "",
    reason: "",
    agreedToRules: false,
  };

  const [experience, setExperience] = useState(application.experience ?? "");
  const [reason, setReason] = useState(application.reason ?? "");
  const [agreedToRules, setAgreedToRules] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const badge = APP_STATUS_BADGE[application.status];
  const isPending = application.status === "PENDING";
  const canGraduate = currentUser.watcherTier >= 1;
  const conductScore = currentUser.conductScore ?? 100;
  const matchesNeeded = Math.max(0, 5 - currentUser.totalMatches);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (experience.trim().length < 10) {
      setError("Describe your officiating, martial arts, or safety experience (min 10 chars).");
      return;
    }
    if (reason.trim().length < 10) {
      setError("Explain why you want to serve as a neutral Watcher (min 10 chars).");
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
              WATCHER CONTROLS LOCKED • FIGHTER ACCOUNT
            </div>
            <h1 className="font-display text-[30px] lg:text-[36px] font-bold uppercase text-[#FFFDF5] [text-shadow:3px_3px_0px_#000] leading-none">
              APPLY TO BECOME A WATCHER
            </h1>
          </div>

          <span
            className={[
              "border-[3px] border-black shadow-[3px_3px_0px_#000] px-3 py-1.5 font-display text-[12px] font-bold uppercase",
              badge.bg,
              badge.text,
            ].join(" ")}
          >
            STATUS: {badge.label}
          </span>
        </div>

        {/* Locked Access Notice */}
        <div className="bg-[#181A38] text-[#FFFDF5] border-[3px] border-black shadow-[4px_4px_0px_#000] p-4 flex items-start gap-3">
          <div className="w-10 h-10 bg-[#FFE600] text-black border-2 border-black flex items-center justify-center shrink-0">
            <Lock className="w-5 h-5" strokeWidth={2.6} />
          </div>
          <div className="min-w-0">
            <div className="font-display text-[14px] font-bold uppercase text-[#FFE600]">
              STRICT ROLE SEPARATION ENFORCED
            </div>
            <p className="font-sans text-sm text-[#FFFDF5]/85 mt-0.5 leading-snug">
              Watcher dispatch queues, neutral pin dropping, the 4-item safety checklist,
              and live streaming controls are locked server-side to{" "}
              <strong className="text-[#00F0FF]">WATCHER</strong> accounts only. As a{" "}
              <strong className="text-[#FFE600]">FIGHTER</strong>, you can review the role
              rules and apply below.
            </p>
          </div>
        </div>

        {/* Eligibility Tiles */}
        <div className="grid gap-3.5 sm:grid-cols-3">
          <div className="bg-[#FFE600] border-[3px] border-black shadow-[4px_4px_0px_#000] p-4">
            <div className="font-display text-[10px] font-bold uppercase">YOUR TIER</div>
            <div className="font-display text-[20px] font-bold uppercase mt-1">
              {watcherTierLabel(currentUser.watcherTier)}
            </div>
            <div className="font-display text-[11px] font-bold uppercase text-black/75 mt-1">
              {matchesNeeded === 0
                ? "MATCH REQUIREMENT MET ✓"
                : `${matchesNeeded} MORE BOUT${matchesNeeded === 1 ? "" : "S"} FOR TIER 1`}
            </div>
          </div>

          <div className="bg-[#00F0FF] border-[3px] border-black shadow-[4px_4px_0px_#000] p-4">
            <div className="font-display text-[10px] font-bold uppercase">
              MATCHES &amp; CONDUCT
            </div>
            <div className="font-display text-[22px] font-bold uppercase mt-1">
              {currentUser.totalMatches} BOUTS • {conductScore} SCORE
            </div>
            <div className="font-display text-[11px] font-bold uppercase text-black/75 mt-1">
              REQ: 5+ BOUTS • CONDUCT ≥ 80
            </div>
          </div>

          <div className="bg-[#FF3366] text-white border-[3px] border-black shadow-[4px_4px_0px_#000] p-4">
            <div className="font-display text-[10px] font-bold uppercase">
              ACTIVE IN {formatCityDisplay(cityStatus.city)}
            </div>
            <div className="font-display text-[22px] font-bold uppercase mt-1">
              {cityStatus.watchersDispatched} WATCHERS DISPATCHED
            </div>
            <div className="font-display text-[11px] font-bold uppercase text-white/85 mt-1">
              +30 XP PER BOUT OFFICIATED
            </div>
          </div>
        </div>

        {/* Fast-Track Graduation Card (only if Watcher Tier >= 1) */}
        {canGraduate && (
          <section className="bg-[#4ADE80] border-[3px] border-black shadow-[5px_5px_0px_#000] p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <GraduationCap className="w-8 h-8 text-black shrink-0" strokeWidth={2.6} />
              <div>
                <div className="font-display text-[18px] font-bold uppercase leading-none">
                  ELIGIBLE TO GRADUATE TO WATCHER!
                </div>
                <div className="font-display text-[11px] font-bold uppercase text-black/80 mt-0.5">
                  SWITCHING TO WATCHER LOCKS YOUR ACCOUNT OUT OF FIGHTER MATCHMAKING.
                </div>
              </div>
            </div>
            <button
              type="button"
              disabled={promoting}
              onClick={onPromoteToWatcher}
              className="comic-btn cursor-pointer disabled:opacity-60 bg-[#FFE600] hover:bg-[#FFFDF5] px-4 py-2.5 font-display text-[13px] font-bold uppercase flex items-center gap-2"
            >
              <GraduationCap className="w-4 h-4" strokeWidth={2.6} />
              {promoting ? "GRADUATING…" : "GRADUATE TO WATCHER"}
            </button>
          </section>
        )}

        {/* Fighter vs. Watcher Rules Comparison */}
        <section className="grid gap-4 md:grid-cols-2">
          <div className="comic-panel-lg p-4 bg-[#FFFDF5] flex flex-col gap-2.5">
            <div className="flex items-center gap-2 border-b-[3px] border-black pb-2">
              <div className="w-8 h-8 bg-[#FFE600] border-2 border-black flex items-center justify-center">
                <Swords className="w-4 h-4" strokeWidth={2.6} />
              </div>
              <h2 className="font-display text-[18px] font-bold uppercase">
                FIGHTER RULES
              </h2>
            </div>
            <ul className="flex flex-col gap-2 font-sans text-sm font-medium text-black/90">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#16a34a] shrink-0 mt-0.5" />
                <span>Appear on the 10 km fuzzed GPS radar (~400m privacy offset).</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#16a34a] shrink-0 mt-0.5" />
                <span>Send/accept 1v1 challenges with mutual face &amp; name reveal.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#16a34a] shrink-0 mt-0.5" />
                <span>Earn +50 XP per bout, climb city rank, and unlock Watcher Tier 1+.</span>
              </li>
              <li className="flex items-start gap-2">
                <XCircle className="w-4 h-4 text-[#FF3366] shrink-0 mt-0.5" />
                <span>Cannot claim dispatches, pick Watchers, start bouts, or live stream.</span>
              </li>
            </ul>
          </div>

          <div className="comic-panel-lg p-4 bg-[#FFFDF5] flex flex-col gap-2.5">
            <div className="flex items-center gap-2 border-b-[3px] border-black pb-2">
              <div className="w-8 h-8 bg-[#00F0FF] border-2 border-black flex items-center justify-center">
                <Glasses className="w-4 h-4" strokeWidth={2.6} />
              </div>
              <h2 className="font-display text-[18px] font-bold uppercase">
                WATCHER RULES
              </h2>
            </div>
            <ul className="flex flex-col gap-2 font-sans text-sm font-medium text-black/90">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#16a34a] shrink-0 mt-0.5" />
                <span>Receive Rapido-style proximity dispatch offers (25s to accept).</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#16a34a] shrink-0 mt-0.5" />
                <span>Must verify all 4 checks (Genuine, Identity, No Weapons, Solo 1v1).</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#16a34a] shrink-0 mt-0.5" />
                <span>Exclusive right to broadcast live on SPAR once a match is LIVE.</span>
              </li>
              <li className="flex items-start gap-2">
                <XCircle className="w-4 h-4 text-[#FF3366] shrink-0 mt-0.5" />
                <span>Hidden from Fighter radar — cannot challenge or fight on a Watcher account.</span>
              </li>
            </ul>
          </div>
        </section>

        {/* Application Form / Pending Status */}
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

          {isPending ? (
            <div className="bg-white border-[3px] border-black shadow-[4px_4px_0px_#000] p-4 flex flex-col gap-2">
              <div className="flex items-center gap-2 font-display text-[16px] font-bold uppercase text-black">
                <Clock className="w-5 h-5 text-[#FF3366]" strokeWidth={2.6} />
                APPLICATION SUBMITTED — PENDING REVIEW
              </div>
              <p className="font-sans text-sm text-black/80">
                Your Watcher application is currently under review. Watcher controls will
                unlock automatically once your account is promoted to{" "}
                <strong>WATCHER</strong>.
              </p>
              {application.submittedAt && (
                <div className="font-display text-[11px] font-bold uppercase text-black/65">
                  SUBMITTED: {new Date(application.submittedAt).toLocaleString()}
                </div>
              )}
              {application.experience && (
                <div className="border-t-2 border-black/20 pt-2 mt-1 font-sans text-xs text-black/80">
                  <strong>Experience:</strong> {application.experience}
                </div>
              )}
            </div>
          ) : (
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
                  minLength={10}
                  maxLength={1000}
                  rows={3}
                  value={experience}
                  onChange={(e) => setExperience(e.target.value)}
                  placeholder="Share gyms, sparring supervision, refereeing, or first-aid background..."
                  className="bg-white border-[2.5px] border-black px-3 py-2 font-sans text-sm font-medium focus:outline-none focus:bg-[#FFE600]/20 resize-y"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-display text-[11px] font-bold uppercase tracking-[0.05em]">
                  WHY DO YOU WANT TO BE A NEUTRAL WATCHER?
                </span>
                <textarea
                  required
                  minLength={10}
                  maxLength={1000}
                  rows={3}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Explain how you'll keep bouts safe, fair, and strictly verified..."
                  className="bg-white border-[2.5px] border-black px-3 py-2 font-sans text-sm font-medium focus:outline-none focus:bg-[#FFE600]/20 resize-y"
                />
              </label>

              <button
                type="button"
                onClick={() => setAgreedToRules((v) => !v)}
                className={[
                  "cursor-pointer border-[2.5px] border-black shadow-[3px_3px_0px_#000] px-3.5 py-2.5 flex items-center gap-2.5 text-left font-display text-[12px] font-bold uppercase",
                  agreedToRules ? "bg-[#4ADE80]/35" : "bg-white hover:bg-[#fff6bf]",
                ].join(" ")}
              >
                {agreedToRules ? (
                  <CheckSquare className="w-5 h-5 shrink-0" strokeWidth={2.6} />
                ) : (
                  <Square className="w-5 h-5 shrink-0" strokeWidth={2.6} />
                )}
                <span>
                  I agree to the Fighter vs. Watcher neutrality, safety &amp; role separation rules
                </span>
              </button>

              <button
                type="submit"
                disabled={submitting}
                className="comic-btn cursor-pointer disabled:opacity-60 w-full sm:w-auto sm:self-start bg-[#FFE600] hover:bg-[#4ADE80] px-5 py-2.5 font-display text-[14px] font-bold uppercase flex items-center justify-center gap-2"
              >
                <Send className="w-4 h-4" strokeWidth={2.6} />
                {submitting ? "SUBMITTING…" : "SUBMIT WATCHER APPLICATION"}
              </button>
            </form>
          )}
        </section>
      </div>
    </div>
  );
}
