import { useState } from "react";
import {
  ArrowRight,
  Camera,
  CheckCircle2,
  ChevronDown,
  Eye,
  Glasses,
  Lock,
  MapPin,
  Menu,
  Mic,
  Radio,
  ShieldCheck,
  Swords,
  Tv,
  Video,
  X,
  Zap,
} from "lucide-react";

interface LandingPageProps {
  onLogin: () => void;
  onSignup: () => void;
}

function SparEmblem({ className = "w-10 h-10" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      className={className}
      aria-hidden="true"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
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

const STEPS = [
  {
    num: "01",
    title: "Challenge & Accept",
    accent: "bg-[#FFE600]",
    desc: "Fighters discover nearby opponents on a 10 km fuzzed GPS radar. Fighter A sends a challenge; Fighter B accepts to unlock mutual identity review, and both confirm.",
  },
  {
    num: "02",
    title: "Watcher Dispatch",
    accent: "bg-[#00F0FF]",
    desc: "Online Watchers ping their GPS location. SPAR calculates the midpoint between both fighters and sends a private 25-second dispatch offer to the closest available Watcher.",
  },
  {
    num: "03",
    title: "Lock Pin & Pre-Match Check",
    accent: "bg-[#FF3366] text-white",
    desc: "The assigned Watcher locks a neutral meetup pin on the map and completes all 4 pre-match verification checks before transitioning the bout to LIVE.",
  },
  {
    num: "04",
    title: "Go Live & Watch",
    accent: "bg-[#4ADE80]",
    desc: "Only the assigned Watcher can publish live video and audio from their device. Spectators join the Live Fights feed with subscribe-only access in real time.",
  },
];

const ROLES = [
  {
    tag: "FIGHTER",
    title: "Fighters",
    subtitle: "Compete on the 10 km radar",
    bg: "bg-[#FFE600]",
    icon: Swords,
    points: [
      "Appear on the privacy-fuzzed radar (~400 m offset).",
      "Challenge opponents, accept bouts, and confirm after mutual reveal.",
      "Track the assigned Watcher's live beacon and locked meetup pin.",
      "Toggle into watch-only USER mode anytime or apply to become a Watcher.",
    ],
  },
  {
    tag: "WATCHER",
    title: "Watchers",
    subtitle: "Verify, officiate & broadcast",
    bg: "bg-[#00F0FF]",
    icon: Glasses,
    points: [
      "Go on duty with GPS to receive closest-midpoint dispatch offers.",
      "Lock the meetup location pin and complete the 4-item safety checklist.",
      "Hold exclusive publishing permissions to stream live video & audio.",
      "Submit match results and switch freely between WATCHER, FIGHTER, and USER modes.",
    ],
  },
  {
    tag: "USER",
    title: "Spectators / Viewers",
    subtitle: "Watch-only live fight feed",
    bg: "bg-[#FFFDF5]",
    icon: Tv,
    points: [
      "Sign up with just a call sign, email, and password—no GPS or physical stats needed.",
      "Browse active broadcasts inside the dedicated Live Fights feed.",
      "Tune in with view-only (subscribe-only) LiveKit access.",
      "Explore public fighter rankings on the Leaderboard with private data hidden.",
    ],
  },
];

const FEATURES = [
  {
    title: "Real-Time Match & Dispatch Sync",
    desc: "Instant Socket.IO updates power challenges, face reveals, 25-second Watcher offers, live pin locks, and broadcast banners without refreshing.",
    icon: Radio,
    bg: "bg-[#FFE600]",
  },
  {
    title: "GPS Discovery & Locked Map Pins",
    desc: "Haversine proximity matching pairs fighters within 10 km and dispatches the closest Watcher, while keeping fighter locations fuzzed until meetup.",
    icon: MapPin,
    bg: "bg-[#00F0FF]",
  },
  {
    title: "Live WebRTC Video & Audio",
    desc: "Assigned Watchers stream camera and microphone directly from their browser over LiveKit with adaptive streaming and automatic reconnect support.",
    icon: Video,
    bg: "bg-[#FF3366] text-white",
  },
  {
    title: "Role-Based Stream Permissions",
    desc: "Backend tokens grant publish permissions strictly to the assigned Watcher on a LIVE bout. Everyone else receives subscribe-only viewing access.",
    icon: Lock,
    bg: "bg-[#4ADE80]",
  },
  {
    title: "4-Item Pre-Match Checklist",
    desc: "The server blocks any bout from going LIVE until the Watcher confirms Genuine Fighters, Identity Verified, No Weapons, and Solo 1v1.",
    icon: ShieldCheck,
    bg: "bg-[#FFE600]",
  },
  {
    title: "Dedicated Live Fights Feed",
    desc: "Viewers get a clean, read-only Live Fights feed and public Fighter Leaderboard with meetup coordinates, real names, and checklists stripped out.",
    icon: Eye,
    bg: "bg-[#00F0FF]",
  },
];

const FAQS = [
  {
    q: "Do viewers need to share GPS, camera, or microphone access?",
    a: "No. USER (watch-only) accounts never trigger GPS tracking, never appear on the radar, and never publish video or audio. Fighters need Location permission for the 10 km radar, and Watchers need Location, Camera, and Microphone permissions to accept dispatches and broadcast.",
  },
  {
    q: "Is my exact location or real name visible on the public radar?",
    a: "No. Public radar pins apply a ~300–500 m privacy offset, and exact coordinates stay server-side for proximity math only. Real names and verified face photos stay hidden until mutual match acceptance (or for the assigned Watcher's private Match Dossier).",
  },
  {
    q: "Can spectators broadcast video or challenge fighters?",
    a: "No. Role permissions are enforced on both the Express API and Socket.IO server. Only the assigned Watcher on a LIVE match receives a publishing token for LiveKit; everyone else gets view-only access.",
  },
  {
    q: "Can I sign up directly as a Watcher?",
    a: "No. Signup supports USER (watch-only) and FIGHTER accounts. Watchers graduate from eligible Fighter accounts through the Watcher Application after meeting the rank requirement.",
  },
];

const NAV_LINKS = [
  { href: "#how-it-works", label: "How It Works" },
  { href: "#roles", label: "Roles" },
  { href: "#features", label: "Features" },
  { href: "#faq", label: "FAQ" },
];

export function LandingPage({ onLogin, onSignup }: LandingPageProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <div className="min-h-[100dvh] w-full bg-[#12132A] text-black relative overflow-x-clip">
      {/* Subtle neo-brutalist grid backdrop (matches AuthScreen) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 opacity-15"
        style={{
          backgroundImage:
            "linear-gradient(to right, #00F0FF 1px, transparent 1px), linear-gradient(to bottom, #00F0FF 1px, transparent 1px)",
          backgroundSize: "44px 44px",
        }}
      />

      {/* ===== Top Navigation Bar ===== */}
      <header className="sticky top-0 z-40 h-[70px] w-full bg-[#FF3366] border-b-[4px] border-black flex items-stretch justify-between">
        <a
          href="#top"
          className="spar-logo-slash relative flex items-center gap-2.5 bg-[#FFE600] pl-4 sm:pl-6 pr-10 sm:pr-12 border-r-[5px] border-black shrink-0 hover:bg-[#ffed33] transition-colors"
        >
          <SparEmblem className="w-9 h-9 sm:w-10 sm:h-10 shrink-0 drop-shadow-[2px_2px_0px_#000]" />
          <div className="leading-none">
            <div className="font-display text-[26px] sm:text-[30px] font-bold italic tracking-tight text-[#FF3366] [text-shadow:2px_2px_0px_#000] leading-[0.9]">
              SPAR
            </div>
            <div className="font-display text-[9px] font-bold tracking-[0.08em] text-black mt-0.5 whitespace-nowrap">
              // STREET MATCHMAKING
            </div>
          </div>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-[-12px] right-[-10px] bottom-[-12px] w-[5px] bg-black rotate-[11deg]"
          />
        </a>

        {/* Desktop Anchor Links */}
        <nav aria-label="Landing sections" className="hidden lg:flex items-center gap-2.5 px-4">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="comic-btn bg-[#00F0FF] hover:bg-[#FFE600] text-black font-display font-bold uppercase text-[13px] tracking-[0.04em] px-3.5 py-1.5 whitespace-nowrap"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-2 sm:gap-2.5 pr-4 sm:pr-6 pl-2 shrink-0">
          <button
            type="button"
            onClick={onLogin}
            className="hidden sm:inline-flex comic-btn cursor-pointer bg-[#FFFDF5] hover:bg-[#00F0FF] text-black font-display font-bold uppercase text-[13px] px-4 py-1.5"
          >
            Log In
          </button>
          <button
            type="button"
            onClick={onSignup}
            className="comic-btn cursor-pointer bg-[#FFE600] hover:bg-[#4ADE80] text-black font-display font-bold uppercase text-[13px] px-3.5 sm:px-4 py-1.5 whitespace-nowrap"
          >
            Sign Up
          </button>
          <button
            type="button"
            aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="lg:hidden comic-btn cursor-pointer w-9 h-9 bg-[#FFFDF5] flex items-center justify-center"
          >
            {mobileMenuOpen ? <X className="w-4 h-4" strokeWidth={3} /> : <Menu className="w-4 h-4" strokeWidth={3} />}
          </button>
        </div>
      </header>

      {/* Mobile Dropdown Nav */}
      {mobileMenuOpen && (
        <div className="lg:hidden sticky top-[70px] z-30 bg-[#FFE600] border-b-[4px] border-black p-3 flex flex-col gap-2">
          <div className="grid grid-cols-2 gap-2">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className="comic-btn bg-[#FFFDF5] text-center font-display font-bold uppercase text-[12px] py-2"
              >
                {link.label}
              </a>
            ))}
          </div>
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onLogin();
            }}
            className="comic-btn cursor-pointer bg-[#00F0FF] font-display font-bold uppercase text-[12px] py-2"
          >
            Log In
          </button>
        </div>
      )}

      <main id="top" className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-16 sm:pt-14 sm:pb-20 flex flex-col gap-16 sm:gap-20">
        {/* ===== Hero Section ===== */}
        <section className="grid gap-10 lg:grid-cols-[1.1fr_0.9fr] items-center">
          <div className="flex flex-col items-start gap-5">
            <div className="inline-flex items-center gap-2 bg-[#FFE600] border-[3px] border-black shadow-[4px_4px_0px_#000] px-3 py-1 font-display text-[11px] sm:text-[12px] font-bold uppercase tracking-[0.06em] -rotate-1">
              <Zap className="w-4 h-4 fill-black" />
              REAL-TIME LOCATION-VERIFIED MATCHMAKING
            </div>

            <h1 className="font-display text-[42px] sm:text-[56px] lg:text-[62px] font-bold uppercase text-[#FFFDF5] [text-shadow:4px_4px_0px_#000] leading-[0.96] tracking-tight">
              CHALLENGE NEARBY.
              <br />
              <span className="text-[#FFE600]">VERIFY</span> WITH A WATCHER.
              <br />
              <span className="text-[#00F0FF]">STREAM LIVE.</span>
            </h1>

            <p className="font-sans text-[16px] sm:text-[18px] text-[#FFFDF5]/90 max-w-xl leading-relaxed">
              SPAR connects fighters on a privacy-fuzzed 10 km GPS radar, dispatches the
              closest verified Watcher to lock the meetup pin and run safety checks, and
              broadcasts live bouts to view-only spectators.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={onSignup}
                className="comic-btn cursor-pointer bg-[#FFE600] hover:bg-[#4ADE80] px-6 py-3 font-display text-[16px] font-bold uppercase tracking-[0.04em] flex items-center gap-2"
              >
                Get Started
                <ArrowRight className="w-5 h-5" strokeWidth={2.8} />
              </button>
              <button
                type="button"
                onClick={onLogin}
                className="comic-btn cursor-pointer bg-[#00F0FF] hover:bg-[#FFFDF5] px-6 py-3 font-display text-[16px] font-bold uppercase tracking-[0.04em]"
              >
                Log In
              </button>
              <a
                href="#how-it-works"
                className="font-display text-[13px] font-bold uppercase text-[#FFE600] hover:underline px-2 py-2"
              >
                How It Works ↓
              </a>
            </div>
          </div>

          {/* Static Visual Preview Frame (Clearly Labeled Preview State) */}
          <div className="relative">
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-[#FF3366] border-[3px] border-black shadow-[6px_6px_0px_#000] translate-x-2.5 translate-y-2.5 rotate-[1.5deg]"
            />
            <div className="relative z-10 comic-halftone border-[3px] border-black shadow-[6px_6px_0px_#000] p-4 sm:p-5 flex flex-col gap-3.5">
              <div className="flex items-center justify-between gap-2 border-b-[3px] border-black pb-2.5">
                <span className="font-display text-[12px] font-bold uppercase tracking-[0.06em] bg-[#12132A] text-[#FFE600] border-2 border-black px-2 py-0.5">
                  UI PREVIEW • EXAMPLE STATE
                </span>
                <span className="font-display text-[10px] font-bold uppercase text-black/70">
                  NOT LIVE DATA
                </span>
              </div>

              {/* Example Status Flow Badges */}
              <div className="grid grid-cols-3 gap-2">
                <div className="bg-[#00F0FF] border-2 border-black shadow-[2px_2px_0px_#000] p-2 text-center">
                  <div className="font-display text-[9px] font-bold uppercase text-black/75">
                    DISPATCH
                  </div>
                  <div className="font-display text-[12px] font-bold uppercase mt-0.5">
                    WATCHER ONLINE
                  </div>
                </div>
                <div className="bg-[#FFE600] border-2 border-black shadow-[2px_2px_0px_#000] p-2 text-center">
                  <div className="font-display text-[9px] font-bold uppercase text-black/75">
                    MEETUP
                  </div>
                  <div className="font-display text-[12px] font-bold uppercase mt-0.5">
                    PIN LOCKED
                  </div>
                </div>
                <div className="bg-[#FF3366] text-white border-2 border-black shadow-[2px_2px_0px_#000] p-2 text-center">
                  <div className="font-display text-[9px] font-bold uppercase text-white/85">
                    STREAM
                  </div>
                  <div className="font-display text-[12px] font-bold uppercase mt-0.5">
                    ● MATCH LIVE
                  </div>
                </div>
              </div>

              {/* Example Lifecycle Pipeline */}
              <div className="bg-white border-[2.5px] border-black p-3 flex flex-col gap-2">
                <div className="font-display text-[10px] font-bold uppercase text-black/70">
                  REAL MATCH STATUS LIFECYCLE
                </div>
                <div className="flex flex-wrap items-center gap-1.5 font-display text-[10px] font-bold uppercase">
                  {["CHALLENGED", "AGREED", "SEARCHING WATCHER", "LOCKED", "LIVE", "COMPLETED"].map(
                    (stage, idx, arr) => (
                      <span key={stage} className="inline-flex items-center gap-1.5">
                        <span
                          className={[
                            "border-2 border-black px-1.5 py-0.5",
                            stage === "LIVE"
                              ? "bg-[#4ADE80]"
                              : stage === "LOCKED"
                                ? "bg-[#FFE600]"
                                : "bg-[#FFFDF5]",
                          ].join(" ")}
                        >
                          {stage}
                        </span>
                        {idx < arr.length - 1 && <span>→</span>}
                      </span>
                    )
                  )}
                </div>
              </div>

              {/* Example 4-Check Verification Preview */}
              <div className="bg-white border-[2.5px] border-black p-3 flex flex-col gap-1.5">
                <div className="font-display text-[10px] font-bold uppercase text-black/70 mb-0.5">
                  WATCHER PRE-MATCH CHECKLIST
                </div>
                {[
                  "Fighters are genuine",
                  "Identity & face verified",
                  "No weapons / safe gear",
                  "Solo 1v1 confirmed",
                ].map((item) => (
                  <div key={item} className="flex items-center gap-2 font-display text-[11px] font-bold uppercase">
                    <CheckCircle2 className="w-4 h-4 text-[#16a34a] shrink-0" strokeWidth={2.6} />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ===== How It Works ===== */}
        <section id="how-it-works" className="scroll-mt-24 flex flex-col gap-6">
          <div>
            <span className="inline-block -rotate-1 bg-[#FFE600] border-[3px] border-black shadow-[3px_3px_0px_#000] px-3 py-0.5 font-display text-[11px] font-bold uppercase tracking-[0.06em] mb-2">
              STEP-BY-STEP MATCH FLOW
            </span>
            <h2 className="font-display text-[32px] sm:text-[40px] font-bold uppercase text-[#FFFDF5] [text-shadow:3px_3px_0px_#000] leading-none">
              HOW IT WORKS
            </h2>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((step) => (
              <article key={step.num} className="comic-panel-lg p-5 flex flex-col gap-3">
                <div className={`self-start ${step.accent} border-[2.5px] border-black shadow-[2px_2px_0px_#000] px-2.5 py-1 font-display text-[16px] font-bold leading-none`}>
                  {step.num}
                </div>
                <h3 className="font-display text-[20px] font-bold uppercase leading-tight">
                  {step.title}
                </h3>
                <p className="font-sans text-[14px] text-black/80 leading-relaxed">
                  {step.desc}
                </p>
              </article>
            ))}
          </div>
        </section>

        {/* ===== Roles Breakdown ===== */}
        <section id="roles" className="scroll-mt-24 flex flex-col gap-6">
          <div>
            <span className="inline-block -rotate-1 bg-[#00F0FF] border-[3px] border-black shadow-[3px_3px_0px_#000] px-3 py-0.5 font-display text-[11px] font-bold uppercase tracking-[0.06em] mb-2">
              WHO SPAR IS FOR
            </span>
            <h2 className="font-display text-[32px] sm:text-[40px] font-bold uppercase text-[#FFFDF5] [text-shadow:3px_3px_0px_#000] leading-none">
              THREE ROLES. STRICT BOUNDARIES.
            </h2>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            {ROLES.map((role) => {
              const Icon = role.icon;
              return (
                <article
                  key={role.tag}
                  className={`${role.bg} border-[3px] border-black shadow-[6px_6px_0px_#000] p-5 flex flex-col gap-3`}
                >
                  <div className="flex items-center justify-between gap-2 border-b-[3px] border-black pb-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-10 h-10 bg-white border-[2.5px] border-black flex items-center justify-center shrink-0">
                        <Icon className="w-5 h-5 text-black" strokeWidth={2.6} />
                      </div>
                      <div>
                        <h3 className="font-display text-[21px] font-bold uppercase leading-none">
                          {role.title}
                        </h3>
                        <div className="font-display text-[10px] font-bold uppercase text-black/75 mt-0.5">
                          {role.subtitle}
                        </div>
                      </div>
                    </div>
                    <span className="bg-black text-[#FFE600] px-2 py-0.5 font-display text-[9px] font-bold uppercase tracking-[0.06em]">
                      {role.tag}
                    </span>
                  </div>

                  <ul className="flex flex-col gap-2 font-sans text-[14px] font-medium text-black/90">
                    {role.points.map((pt) => (
                      <li key={pt} className="flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-black shrink-0 mt-0.5" strokeWidth={2.6} />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </article>
              );
            })}
          </div>
        </section>

        {/* ===== Key Features Grid ===== */}
        <section id="features" className="scroll-mt-24 flex flex-col gap-6">
          <div>
            <span className="inline-block -rotate-1 bg-[#FF3366] text-[#FFE600] border-[3px] border-black shadow-[3px_3px_0px_#000] px-3 py-0.5 font-display text-[11px] font-bold uppercase tracking-[0.06em] mb-2">
              BUILT INTO THE PLATFORM
            </span>
            <h2 className="font-display text-[32px] sm:text-[40px] font-bold uppercase text-[#FFFDF5] [text-shadow:3px_3px_0px_#000] leading-none">
              KEY FEATURES
            </h2>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feat) => {
              const Icon = feat.icon;
              return (
                <article key={feat.title} className="comic-panel-lg p-5 flex flex-col gap-3">
                  <div className={`w-11 h-11 ${feat.bg} border-[2.5px] border-black shadow-[2px_2px_0px_#000] flex items-center justify-center`}>
                    <Icon className="w-5 h-5" strokeWidth={2.6} />
                  </div>
                  <h3 className="font-display text-[19px] font-bold uppercase leading-tight">
                    {feat.title}
                  </h3>
                  <p className="font-sans text-[14px] text-black/80 leading-relaxed">
                    {feat.desc}
                  </p>
                </article>
              );
            })}
          </div>
        </section>

        {/* ===== Before You Start / Permissions & Safety Info ===== */}
        <section className="comic-panel-lg p-5 sm:p-6 bg-[#FFFDF5] flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b-[3px] border-black pb-2.5">
            <h2 className="font-display text-[22px] sm:text-[26px] font-bold uppercase leading-none">
              BEFORE YOU START // PERMISSIONS &amp; PRIVACY
            </h2>
            <span className="bg-[#4ADE80] border-2 border-black px-2.5 py-0.5 font-display text-[10px] font-bold uppercase">
              HTTPS / LOCALHOST
            </span>
          </div>

          <div className="grid gap-3 md:grid-cols-3">
            <div className="bg-[#FFE600]/30 border-[2.5px] border-black p-3.5 flex items-start gap-3">
              <div className="flex flex-col gap-1 shrink-0 pt-0.5">
                <MapPin className="w-5 h-5 text-black" strokeWidth={2.6} />
              </div>
              <div>
                <div className="font-display text-[13px] font-bold uppercase">Fighters</div>
                <p className="font-sans text-[13px] text-black/85 mt-0.5 leading-snug">
                  Allow browser <strong>Location</strong> access to appear on the 10 km radar.
                  Other players only see a fuzzed ~400 m privacy offset.
                </p>
              </div>
            </div>

            <div className="bg-[#00F0FF]/25 border-[2.5px] border-black p-3.5 flex items-start gap-3">
              <div className="flex flex-col gap-1 shrink-0 pt-0.5">
                <Camera className="w-4 h-4 text-black" strokeWidth={2.6} />
                <Mic className="w-4 h-4 text-black" strokeWidth={2.6} />
              </div>
              <div>
                <div className="font-display text-[13px] font-bold uppercase">Watchers</div>
                <p className="font-sans text-[13px] text-black/85 mt-0.5 leading-snug">
                  Allow <strong>Location</strong>, <strong>Camera</strong>, and{" "}
                  <strong>Microphone</strong> permissions over HTTPS to accept dispatches and
                  broadcast live.
                </p>
              </div>
            </div>

            <div className="bg-[#4ADE80]/25 border-[2.5px] border-black p-3.5 flex items-start gap-3">
              <Tv className="w-5 h-5 text-black shrink-0 mt-0.5" strokeWidth={2.6} />
              <div>
                <div className="font-display text-[13px] font-bold uppercase">Viewers (USER)</div>
                <p className="font-sans text-[13px] text-black/85 mt-0.5 leading-snug">
                  Need <strong>no</strong> GPS, camera, or mic permissions at all—just sign in
                  and open Live Fights to watch in real time.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ===== FAQ Section ===== */}
        <section id="faq" className="scroll-mt-24 flex flex-col gap-5">
          <div>
            <span className="inline-block -rotate-1 bg-[#FFE600] border-[3px] border-black shadow-[3px_3px_0px_#000] px-3 py-0.5 font-display text-[11px] font-bold uppercase tracking-[0.06em] mb-2">
              QUICK ANSWERS
            </span>
            <h2 className="font-display text-[32px] sm:text-[40px] font-bold uppercase text-[#FFFDF5] [text-shadow:3px_3px_0px_#000] leading-none">
              FAQ
            </h2>
          </div>

          <div className="flex flex-col gap-3">
            {FAQS.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={faq.q} className="comic-panel overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full cursor-pointer text-left px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 bg-[#FFFDF5] hover:bg-[#fff6bf] transition-colors"
                  >
                    <span className="font-display text-[16px] sm:text-[17px] font-bold uppercase">
                      {faq.q}
                    </span>
                    <ChevronDown
                      className={[
                        "w-5 h-5 shrink-0 transition-transform",
                        isOpen ? "rotate-180" : "",
                      ].join(" ")}
                      strokeWidth={2.8}
                    />
                  </button>
                  {isOpen && (
                    <div className="border-t-[2.5px] border-black bg-white px-4 sm:px-5 py-3.5 font-sans text-[14px] text-black/85 leading-relaxed">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* ===== Bottom CTA Banner ===== */}
        <section className="relative">
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[#00F0FF] border-[3px] border-black shadow-[6px_6px_0px_#000] translate-x-2 translate-y-2"
          />
          <div className="relative z-10 bg-[#FFE600] border-[3px] border-black shadow-[6px_6px_0px_#000] p-6 sm:p-8 flex flex-wrap items-center justify-between gap-5">
            <div className="max-w-xl">
              <h2 className="font-display text-[28px] sm:text-[34px] font-bold uppercase leading-none">
                READY TO STEP IN — OR WATCH LIVE?
              </h2>
              <p className="font-sans text-[15px] font-medium text-black/85 mt-2">
                Create a Fighter or watch-only User account in seconds. No extra setup required.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={onSignup}
                className="comic-btn cursor-pointer bg-[#FF3366] text-white hover:bg-[#12132A] hover:text-[#FFE600] px-6 py-3 font-display text-[15px] font-bold uppercase flex items-center gap-2"
              >
                Create Account
                <ArrowRight className="w-4 h-4" strokeWidth={2.8} />
              </button>
              <button
                type="button"
                onClick={onLogin}
                className="comic-btn cursor-pointer bg-[#FFFDF5] hover:bg-[#00F0FF] px-6 py-3 font-display text-[15px] font-bold uppercase"
              >
                Log In
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* ===== Footer ===== */}
      <footer className="relative z-10 border-t-[4px] border-black bg-[#0d0e20] text-[#FFFDF5] py-6 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <SparEmblem className="w-8 h-8 shrink-0" />
            <div className="font-display text-[14px] font-bold uppercase">
              SPAR <span className="text-[#FFE600]">//</span>{" "}
              <span className="text-[#FFFDF5]/70">REAL-TIME STREET MATCHMAKING</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 font-display text-[12px] font-bold uppercase">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="text-[#FFFDF5]/80 hover:text-[#FFE600]"
              >
                {link.label}
              </a>
            ))}
            <button
              type="button"
              onClick={onLogin}
              className="cursor-pointer text-[#00F0FF] hover:underline uppercase"
            >
              Log In
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
