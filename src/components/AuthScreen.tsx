import { useEffect, useState, type FormEvent } from "react";
import { AlertTriangle, ArrowLeft, Eye, Lock, Play, RefreshCw, Shield, Swords, Tv, Zap } from "lucide-react";
import { API_BASE_URL, ApiError, sparApi } from "../lib/api";

interface AuthScreenProps {
  onAuthenticated: (token: string) => void;
  onEnterDemo: () => void;
  initialMode?: "login" | "signup";
  onBack?: () => void;
}

const FIGHTING_STYLES = [
  "BOXING / MUAY THAI",
  "BOXING",
  "MUAY THAI",
  "KICKBOXING",
  "MMA",
  "WRESTLING / BJJ",
  "FREESTYLE",
];

function AuthEmblem() {
  return (
    <svg
      viewBox="0 0 64 64"
      className="w-12 h-12 shrink-0 drop-shadow-[2px_2px_0px_#000]"
      aria-hidden="true"
      fill="none"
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

export function AuthScreen({
  onAuthenticated,
  onEnterDemo,
  initialMode = "login",
  onBack,
}: AuthScreenProps) {
  const [mode, setMode] = useState<"login" | "signup">(initialMode);
  const [signupRole, setSignupRole] = useState<"FIGHTER" | "USER">("FIGHTER");
  const [apiHealthy, setApiHealthy] = useState<boolean | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Shared credentials
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // Signup-only fields matching spar-backend/src/modules/auth/auth.validation.ts
  const [callSign, setCallSign] = useState("");
  const [realName, setRealName] = useState("");
  const [heightCm, setHeightCm] = useState("180");
  const [weightKg, setWeightKg] = useState("77");
  const [fightingStyle, setFightingStyle] = useState(FIGHTING_STYLES[0]);
  const [city, setCity] = useState("brooklyn");

  const checkHealth = async () => {
    setApiHealthy(null);
    const ok = await sparApi.checkHealth();
    setApiHealthy(ok);
  };

  useEffect(() => {
    void checkHealth();
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      if (mode === "login") {
        const res = await sparApi.login(email.trim(), password);
        onAuthenticated(res.token);
      } else if (signupRole === "USER") {
        const res = await sparApi.signup({
          accountTag: "USER",
          email: email.trim(),
          password,
          callSign: callSign.trim(),
        });
        onAuthenticated(res.token);
      } else {
        const res = await sparApi.signup({
          accountTag: "FIGHTER",
          email: email.trim(),
          password,
          callSign: callSign.trim(),
          realName: realName.trim(),
          heightCm: Number(heightCm),
          weightKg: Number(weightKg),
          fightingStyle,
          city: city.trim().toLowerCase(),
        });
        onAuthenticated(res.token);
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else if (err instanceof TypeError) {
        setError(
          `Cannot reach backend at ${API_BASE_URL}. Make sure spar-backend is running.`
        );
        setApiHealthy(false);
      } else {
        setError("Authentication failed. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[100dvh] w-full bg-[#12132A] flex flex-col items-center justify-center p-4 relative overflow-hidden">
      {/* Subtle neo-brutalist grid background */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 opacity-20"
        style={{
          backgroundImage:
            "linear-gradient(to right, #00F0FF 1px, transparent 1px), linear-gradient(to bottom, #00F0FF 1px, transparent 1px)",
          backgroundSize: "44px 44px",
        }}
      />

      <div className="relative z-10 w-full max-w-[460px] flex flex-col gap-4">
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="self-start comic-btn cursor-pointer bg-[#FFFDF5] hover:bg-[#00F0FF] px-3 py-1 font-display text-[11px] font-bold uppercase flex items-center gap-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" strokeWidth={2.8} />
            Back to Home
          </button>
        )}
        {/* Brand Header */}
        <div className="flex items-center justify-between gap-3">
          <div className="bg-[#FFE600] border-[3px] border-black shadow-[5px_5px_0px_#000] px-4 py-2.5 flex items-center gap-3 -rotate-1">
            <AuthEmblem />
            <div className="leading-none">
              <div className="font-display text-[34px] font-bold italic tracking-tight text-[#FF3366] [text-shadow:2.5px_2.5px_0px_#000] leading-[0.9]">
                SPAR
              </div>
              <div className="font-display text-[10px] font-bold tracking-[0.08em] text-black mt-0.5">
                // STREET MATCHMAKING
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={checkHealth}
            title={`Backend: ${API_BASE_URL}`}
            className={[
              "comic-btn cursor-pointer px-2.5 py-1.5 font-display text-[10px] font-bold uppercase flex items-center gap-1.5",
              apiHealthy === true
                ? "bg-[#4ADE80]"
                : apiHealthy === false
                  ? "bg-[#FF3366] text-white"
                  : "bg-[#FFFDF5]",
            ].join(" ")}
          >
            {apiHealthy === null ? (
              <RefreshCw className="w-3 h-3 animate-spin" />
            ) : (
              <span
                className={[
                  "w-2 h-2 rounded-full border border-black",
                  apiHealthy ? "bg-[#15803d] animate-pulse" : "bg-[#FFE600]",
                ].join(" ")}
              />
            )}
            {apiHealthy === true
              ? "API LIVE"
              : apiHealthy === false
                ? "API OFFLINE"
                : "CHECKING…"}
          </button>
        </div>

        {/* Stacked Auth Card */}
        <div className="relative">
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[#FF3366] border-[3px] border-black shadow-[6px_6px_0px_#000] translate-x-2 translate-y-2 rotate-[1deg]"
          />

          <div className="relative z-10 comic-halftone border-[3px] border-black shadow-[6px_6px_0px_#000] p-5 flex flex-col gap-4">
            {/* Mode Switch Tabs */}
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setError(null);
                }}
                className={[
                  "comic-btn cursor-pointer py-2 font-display text-[14px] font-bold uppercase tracking-[0.04em]",
                  mode === "login"
                    ? "bg-[#FFE600] text-black"
                    : "bg-[#00F0FF] text-black",
                ].join(" ")}
              >
                SIGN IN
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("signup");
                  setError(null);
                }}
                className={[
                  "comic-btn cursor-pointer py-2 font-display text-[14px] font-bold uppercase tracking-[0.04em]",
                  mode === "signup"
                    ? "bg-[#FFE600] text-black"
                    : "bg-[#00F0FF] text-black",
                ].join(" ")}
              >
                CREATE FIGHTER
              </button>
            </div>

            {error && (
              <div
                role="alert"
                className="bg-[#FF3366] text-white border-[2.5px] border-black shadow-[3px_3px_0px_#000] px-3 py-2 flex items-start gap-2 font-display text-[11px] font-bold uppercase leading-snug"
              >
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={2.5} />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="flex flex-col gap-3">
              {mode === "signup" && (
                <div className="flex flex-col gap-1.5 pb-1">
                  <span className="font-display text-[11px] font-bold uppercase tracking-[0.05em]">
                    ACCOUNT TYPE
                  </span>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        setSignupRole("FIGHTER");
                        setError(null);
                      }}
                      className={[
                        "comic-btn cursor-pointer py-2 px-2 font-display text-[12px] font-bold uppercase flex items-center justify-center gap-1.5",
                        signupRole === "FIGHTER"
                          ? "bg-[#FFE600] text-black"
                          : "bg-[#FFFDF5] text-black hover:bg-[#fff6bf]",
                      ].join(" ")}
                    >
                      <Swords className="w-4 h-4 shrink-0" strokeWidth={2.6} />
                      FIGHTER
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSignupRole("USER");
                        setError(null);
                      }}
                      className={[
                        "comic-btn cursor-pointer py-2 px-2 font-display text-[11px] font-bold uppercase flex items-center justify-center gap-1.5 leading-tight",
                        signupRole === "USER"
                          ? "bg-[#00F0FF] text-black"
                          : "bg-[#FFFDF5] text-black hover:bg-[#e0fcff]",
                      ].join(" ")}
                    >
                      <Tv className="w-4 h-4 shrink-0" strokeWidth={2.6} />
                      USER (WATCH ONLY)
                    </button>
                  </div>
                  {signupRole === "USER" && (
                    <div className="bg-[#00F0FF]/20 border-2 border-black px-2.5 py-1.5 font-display text-[10px] font-bold uppercase text-black leading-snug">
                      User accounts are watch-only and cannot switch to Fighter or Watcher.
                    </div>
                  )}
                </div>
              )}

              {mode === "signup" && signupRole === "USER" && (
                <label className="flex flex-col gap-1">
                  <span className="font-display text-[11px] font-bold uppercase tracking-[0.05em] flex items-center gap-1">
                    <Eye className="w-3.5 h-3.5" /> USERNAME (CALL SIGN)
                  </span>
                  <input
                    type="text"
                    required
                    minLength={3}
                    maxLength={20}
                    value={callSign}
                    onChange={(e) => setCallSign(e.target.value)}
                    placeholder="RING_FAN_99"
                    className="bg-white border-[2.5px] border-black px-3 py-2 font-display text-sm font-bold uppercase focus:outline-none focus:bg-[#00F0FF]/20"
                  />
                </label>
              )}

              <label className="flex flex-col gap-1">
                <span className="font-display text-[11px] font-bold uppercase tracking-[0.05em]">
                  EMAIL
                </span>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="fighter@spar.city"
                  className="bg-white border-[2.5px] border-black px-3 py-2 font-sans text-sm font-semibold focus:outline-none focus:bg-[#FFE600]/20"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-display text-[11px] font-bold uppercase tracking-[0.05em]">
                  PASSWORD {mode === "signup" && "(MIN 6 CHARS)"}
                </span>
                <input
                  type="password"
                  required
                  minLength={mode === "signup" ? 6 : 1}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="bg-white border-[2.5px] border-black px-3 py-2 font-sans text-sm font-semibold focus:outline-none focus:bg-[#FFE600]/20"
                />
              </label>

              {mode === "signup" && signupRole === "FIGHTER" && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label className="flex flex-col gap-1">
                      <span className="font-display text-[11px] font-bold uppercase tracking-[0.05em] flex items-center gap-1">
                        <Eye className="w-3.5 h-3.5" /> CALL SIGN (PUBLIC)
                      </span>
                      <input
                        type="text"
                        required
                        minLength={3}
                        maxLength={20}
                        value={callSign}
                        onChange={(e) => setCallSign(e.target.value)}
                        placeholder="APEX-03"
                        className="bg-white border-[2.5px] border-black px-3 py-2 font-display text-sm font-bold uppercase focus:outline-none focus:bg-[#FFE600]/20"
                      />
                    </label>

                    <label className="flex flex-col gap-1">
                      <span className="font-display text-[11px] font-bold uppercase tracking-[0.05em] flex items-center gap-1">
                        <Lock className="w-3.5 h-3.5 text-[#FF3366]" /> REAL NAME (PRIVATE)
                      </span>
                      <input
                        type="text"
                        required
                        minLength={2}
                        value={realName}
                        onChange={(e) => setRealName(e.target.value)}
                        placeholder="Locked until accept"
                        className="bg-white border-[2.5px] border-black px-3 py-2 font-sans text-sm font-semibold focus:outline-none focus:bg-[#FFE600]/20"
                      />
                    </label>
                  </div>

                  <div className="grid grid-cols-3 gap-2.5">
                    <label className="flex flex-col gap-1">
                      <span className="font-display text-[10px] font-bold uppercase">
                        HEIGHT (CM)
                      </span>
                      <input
                        type="number"
                        required
                        min={120}
                        max={250}
                        value={heightCm}
                        onChange={(e) => setHeightCm(e.target.value)}
                        className="bg-white border-[2.5px] border-black px-2.5 py-2 font-display text-sm font-bold focus:outline-none focus:bg-[#FFE600]/20"
                      />
                    </label>

                    <label className="flex flex-col gap-1">
                      <span className="font-display text-[10px] font-bold uppercase">
                        WEIGHT (KG)
                      </span>
                      <input
                        type="number"
                        required
                        min={35}
                        max={200}
                        value={weightKg}
                        onChange={(e) => setWeightKg(e.target.value)}
                        className="bg-white border-[2.5px] border-black px-2.5 py-2 font-display text-sm font-bold focus:outline-none focus:bg-[#FFE600]/20"
                      />
                    </label>

                    <label className="flex flex-col gap-1">
                      <span className="font-display text-[10px] font-bold uppercase">
                        CITY
                      </span>
                      <input
                        type="text"
                        required
                        minLength={2}
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder="brooklyn"
                        className="bg-white border-[2.5px] border-black px-2.5 py-2 font-display text-sm font-bold lowercase focus:outline-none focus:bg-[#FFE600]/20"
                      />
                    </label>
                  </div>

                  <label className="flex flex-col gap-1">
                    <span className="font-display text-[11px] font-bold uppercase tracking-[0.05em]">
                      FIGHTING STYLE
                    </span>
                    <select
                      value={fightingStyle}
                      onChange={(e) => setFightingStyle(e.target.value)}
                      className="bg-white border-[2.5px] border-black px-3 py-2 font-display text-sm font-bold uppercase focus:outline-none focus:bg-[#FFE600]/20"
                    >
                      {FIGHTING_STYLES.map((style) => (
                        <option key={style} value={style}>
                          {style}
                        </option>
                      ))}
                    </select>
                  </label>
                </>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="comic-btn cursor-pointer mt-1 w-full bg-[#FFE600] hover:bg-[#ffed33] disabled:opacity-60 py-2.5 px-4 flex items-center justify-center gap-2 font-display text-[17px] font-bold uppercase tracking-[0.05em]"
              >
                <Zap className="w-5 h-5 fill-black" strokeWidth={2.5} />
                {submitting
                  ? "CONNECTING…"
                  : mode === "login"
                    ? "ENTER SPAR"
                    : signupRole === "USER"
                      ? "CREATE WATCH-ONLY ACCOUNT"
                      : "REGISTER & DROP IN"}
              </button>
            </form>

            <div className="border-t-2 border-black/80 pt-3 flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2 text-[10px] font-display font-bold uppercase text-black/75">
                <span className="flex items-center gap-1">
                  <Shield className="w-3.5 h-3.5 text-[#FF3366]" strokeWidth={2.5} />
                  API: {API_BASE_URL}
                </span>
                <span>JWT + SOCKET.IO</span>
              </div>

              <button
                type="button"
                onClick={onEnterDemo}
                className="comic-btn cursor-pointer w-full bg-[#FFFDF5] hover:bg-[#00F0FF] py-1.5 px-3 font-display text-[11px] font-bold uppercase flex items-center justify-center gap-1.5"
              >
                <Play className="w-3.5 h-3.5 fill-black" />
                PREVIEW WITH SAMPLE DATA (OFFLINE DEMO)
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
