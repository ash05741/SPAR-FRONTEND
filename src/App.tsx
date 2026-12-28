import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Glasses, MapPin, RefreshCw, Video, Zap } from "lucide-react";
import { Navbar } from "./components/Navbar";
import { CitySidebar } from "./components/CitySidebar";
import { RadarMap } from "./components/RadarMap";
import { OpponentCard } from "./components/OpponentCard";
import { AuthScreen } from "./components/AuthScreen";
import { LandingPage } from "./components/LandingPage";
import { MatchFlowModal } from "./components/MatchFlowModal";
import { WatcherDashboard } from "./components/WatcherDashboard";
import { WatcherApplication } from "./components/WatcherApplication";
import { UserDashboard } from "./components/UserDashboard";
import {
  HistoryView,
  LeaderboardView,
  MatchesView,
  ProfileView,
} from "./components/SecondaryViews";
import {
  BROOKLYN_CENTER,
  CURRENT_USER,
  DEFAULT_CITY,
  MOCK_ACTIVE_MATCHES,
  MOCK_CITY_STATUS,
  MOCK_FIGHTERS,
  MOCK_HISTORY,
  MOCK_LEADERBOARD,
} from "./data/mockData";
import { resolveAvatarUrl } from "./data/avatars";
import { ApiError, sparApi } from "./lib/api";
import {
  createSparSocket,
  disconnectSparSocket,
  getSparSocket,
} from "./lib/socket";
import type {
  ActiveMode,
  BackendRadarFighter,
  BackendUser,
  CityStatus,
  ConnectionMode,
  Coordinates,
  DispatchOffer,
  LeaderboardEntry,
  LiveFightEntry,
  MatchChecklist,
  MatchOutcome,
  MatchSummary,
  NavTab,
  PublicFighterCard,
  WatcherSettings,
} from "./types";

const TOKEN_STORAGE_KEY = "spar_jwt_token";

const EMPTY_CHECKLIST: MatchChecklist = {
  fightersGenuine: false,
  identityVerified: false,
  noWeapons: false,
  soloConfirmed: false,
};

function toPublicCard(user: BackendUser, fallbackCoords: Coordinates): PublicFighterCard {
  const userId = user._id || user.id || user.callSign;
  return {
    userId,
    callSign: user.callSign,
    avatarUrl: resolveAvatarUrl(user.avatarUrl, user.callSign),
    heightCm: user.heightCm ?? 0,
    weightKg: user.weightKg ?? 0,
    fightingStyle: user.fightingStyle || "FREESTYLE",
    rank: user.rank,
    xp: user.xp,
    wins: user.wins,
    losses: user.losses,
    totalMatches: user.totalMatches,
    conductScore: user.conductScore ?? 100,
    watcherTier: user.watcherTier,
    accountTag: user.accountTag ?? "FIGHTER",
    activeMode: user.activeMode ?? user.accountTag ?? "FIGHTER",
    watcherApplication: user.watcherApplication ?? {
      status: "NONE",
      experience: "",
      reason: "",
      agreedToRules: false,
    },
    city: user.city,
    fuzzedCoords: fallbackCoords,
  };
}

function normalizeRadarFighter(
  fighter: BackendRadarFighter,
  leaderboardById: Map<string, LeaderboardEntry>
): PublicFighterCard {
  const entry = leaderboardById.get(fighter.userId);
  return {
    userId: fighter.userId,
    callSign: fighter.callSign,
    avatarUrl: resolveAvatarUrl(fighter.avatarUrl, fighter.callSign),
    heightCm: fighter.heightCm,
    weightKg: fighter.weightKg,
    fightingStyle: fighter.fightingStyle || "FREESTYLE",
    rank: fighter.rank,
    xp: fighter.xp ?? entry?.xp ?? fighter.rank,
    wins: fighter.wins,
    losses: fighter.losses,
    totalMatches:
      fighter.totalMatches ?? entry?.totalMatches ?? fighter.wins + fighter.losses,
    watcherTier: fighter.watcherTier ?? entry?.watcherTier ?? 0,
    city: fighter.city,
    fuzzedCoords: fighter.fuzzedCoords,
    distanceKm: fighter.distanceKm,
  };
}

export default function App() {
  const [token, setToken] = useState<string | null>(() => {
    try {
      return window.localStorage.getItem(TOKEN_STORAGE_KEY);
    } catch {
      return null;
    }
  });
  const [authView, setAuthView] = useState<"landing" | "login" | "signup">("landing");
  const [mode, setMode] = useState<ConnectionMode>("live");
  const [bootstrapping, setBootstrapping] = useState<boolean>(Boolean(token));

  const [activeTab, setActiveTab] = useState<NavTab>("radar");
  const [isOnline, setIsOnline] = useState(true);
  const [socketConnected, setSocketConnected] = useState(false);
  const [geoStatus, setGeoStatus] = useState("ACQUIRING GPS…");
  // Real browser GPS coordinates (null until first live fix; Demo Mode sets Brooklyn)
  const [myCoords, setMyCoords] = useState<Coordinates | null>(null);

  const [currentUser, setCurrentUser] = useState<PublicFighterCard | null>(null);
  const [fighters, setFighters] = useState<PublicFighterCard[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [cityStatus, setCityStatus] = useState<CityStatus>({
    city: "",
    fightersOnline: 0,
    liveSpars: 0,
    watchersDispatched: 0,
  });

  const [selectedFighter, setSelectedFighter] = useState<PublicFighterCard | null>(null);
  const [matches, setMatches] = useState<MatchSummary[]>([]);
  const [history, setHistory] = useState<MatchSummary[]>([]);
  const [challengedIds, setChallengedIds] = useState<Set<string>>(() => new Set());
  const [activeModalMatchId, setActiveModalMatchId] = useState<string | null>(null);
  const [switchingMode, setSwitchingMode] = useState(false);

  // Watcher-side state (strictly populated ONLY for accountTag === "WATCHER")
  const [watcherOnline, setWatcherOnline] = useState(false);
  const [watcherSettings, setWatcherSettings] = useState<WatcherSettings | null>(null);
  const [dispatchOffer, setDispatchOffer] = useState<DispatchOffer | null>(null);
  const [claimedMatch, setClaimedMatch] = useState<MatchSummary | null>(null);

  // Live city stream notification banner & Spectator live fights feed
  const [liveMatches, setLiveMatches] = useState<LiveFightEntry[]>([]);
  const [loadingLive, setLoadingLive] = useState(false);
  const [liveStreamBanner, setLiveStreamBanner] = useState<{
    matchId: string;
    watcherCallSign?: string;
  } | null>(null);

  const [toast, setToast] = useState<string | null>(null);

  // Refs read inside the [token]-only Socket.IO effect so it NEVER reconnects on state changes
  const pendingChallengeRef = useRef<PublicFighterCard | null>(null);
  const leaderboardRef = useRef<LeaderboardEntry[]>([]);
  leaderboardRef.current = leaderboard;
  const myCoordsRef = useRef<Coordinates | null>(myCoords);
  myCoordsRef.current = myCoords;
  const currentUserRef = useRef<PublicFighterCard | null>(currentUser);
  currentUserRef.current = currentUser;
  const isOnlineRef = useRef<boolean>(isOnline);
  isOnlineRef.current = isOnline;
  const watcherOnlineRef = useRef<boolean>(watcherOnline);
  watcherOnlineRef.current = watcherOnline;
  const modeRef = useRef<ConnectionMode>(mode);
  modeRef.current = mode;
  const tokenRef = useRef<string | null>(token);
  tokenRef.current = token;
  const toastTimerRef = useRef<number | null>(null);

  const isWatcherAccount = currentUser?.accountTag === "WATCHER";
  const isInWatcherMode = currentUser?.activeMode === "WATCHER";
  const isInUserMode = currentUser?.activeMode === "USER";

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToast((curr) => (curr === message ? null : curr));
    }, 3400);
  }, []);
  const showToastRef = useRef(showToast);
  showToastRef.current = showToast;

  const refreshCityData = useCallback(
    async (authToken: string, city: string) => {
      try {
        const [lbRes, statusRes] = await Promise.all([
          sparApi.getCityLeaderboard(city, authToken),
          sparApi.getCityStatus(city, authToken),
        ]);
        const normalizedLb = lbRes.leaderboard.map((entry) => ({
          ...entry,
          avatarUrl: resolveAvatarUrl(entry.avatarUrl, entry.callSign),
        }));
        setLeaderboard(normalizedLb);
        setCityStatus(statusRes);
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) {
          showToastRef.current("SESSION EXPIRED — PLEASE SIGN IN AGAIN");
        }
      }
    },
    []
  );
  const refreshCityDataRef = useRef(refreshCityData);
  refreshCityDataRef.current = refreshCityData;

  const refreshLiveMatches = useCallback(async (authToken: string) => {
    setLoadingLive(true);
    try {
      const res = await sparApi.getLiveMatches(authToken);
      setLiveMatches(res.matches);
    } catch {
      // Keep previous list on transient error
    } finally {
      setLoadingLive(false);
    }
  }, []);
  const refreshLiveMatchesRef = useRef(refreshLiveMatches);
  refreshLiveMatchesRef.current = refreshLiveMatches;

  const refreshMe = useCallback(async (authToken: string) => {
    const { user } = await sparApi.getMe(authToken);
    const card = toPublicCard(user, myCoordsRef.current ?? BROOKLYN_CENTER);
    setCurrentUser(card);
    if (card.activeMode === "USER") {
      void refreshLiveMatchesRef.current(authToken);
    } else if (card.activeMode === "WATCHER") {
      setActiveTab((tab) => (tab === "radar" || tab === "matches" ? "watchers" : tab));
    }
    return user;
  }, []);
  const refreshMeRef = useRef(refreshMe);
  refreshMeRef.current = refreshMe;

  const handleLogout = useCallback(() => {
    disconnectSparSocket();
    setSocketConnected(false);
    setToken(null);
    setCurrentUser(null);
    setFighters([]);
    setLeaderboard([]);
    setMatches([]);
    setHistory([]);
    setSelectedFighter(null);
    setChallengedIds(new Set());
    setWatcherOnline(false);
    setWatcherSettings(null);
    setDispatchOffer(null);
    setClaimedMatch(null);
    setLiveMatches([]);
    setLiveStreamBanner(null);
    setActiveModalMatchId(null);
    setCityStatus({
      city: "",
      fightersOnline: 0,
      liveSpars: 0,
      watchersDispatched: 0,
    });
    setMyCoords(null);
    setGeoStatus("ACQUIRING GPS…");
    setAuthView("landing");
    setMode("live");
    try {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const handleAuthenticated = useCallback((newToken: string) => {
    try {
      window.localStorage.setItem(TOKEN_STORAGE_KEY, newToken);
    } catch {
      // Ignore storage errors
    }
    setMode("live");
    setBootstrapping(true);
    setToken(newToken);
  }, []);

  const handleEnterDemo = useCallback(() => {
    disconnectSparSocket();
    setSocketConnected(false);
    setToken(null);
    setMode("demo");
    setBootstrapping(false);
    setCurrentUser({ ...CURRENT_USER, accountTag: "FIGHTER", activeMode: "FIGHTER" });
    setFighters(MOCK_FIGHTERS);
    setLeaderboard(MOCK_LEADERBOARD);
    setCityStatus(MOCK_CITY_STATUS);
    setSelectedFighter(MOCK_FIGHTERS[0] ?? null);
    setMatches(MOCK_ACTIVE_MATCHES);
    setHistory(MOCK_HISTORY);
    setGeoStatus("DEMO (BROOKLYN)");
    setMyCoords(CURRENT_USER.fuzzedCoords);
    setActiveTab("radar");
    showToast("OFFLINE DEMO MODE ACTIVE");
  }, [showToast]);

  // Toggle activeMode ("FIGHTER" <-> "USER" or "WATCHER" <-> "USER")
  const handleSwitchMode = useCallback(
    async (targetMode: ActiveMode) => {
      if (!currentUser) return;
      if (currentUser.accountTag === "USER") return;

      const leaveCurrentSocketPresence = () => {
        const sock = getSparSocket();
        if (currentUser.activeMode === "FIGHTER" && targetMode !== "FIGHTER") {
          sock?.emit("radar:leave");
        } else if (currentUser.activeMode === "WATCHER" && targetMode !== "WATCHER") {
          sock?.emit("watcher:leave");
          setWatcherOnline(false);
        }
      };

      if (mode === "demo") {
        leaveCurrentSocketPresence();
        setCurrentUser({ ...currentUser, activeMode: targetMode });
        if (targetMode === "USER") {
          setMyCoords(null);
          setGeoStatus("PAUSED (USER MODE)");
        } else if (targetMode === "FIGHTER") {
          setActiveTab("radar");
        } else if (targetMode === "WATCHER") {
          setActiveTab("watchers");
        }
        showToast(`SWITCHED TO ${targetMode} MODE (DEMO)`);
        return;
      }

      if (!token) return;
      setSwitchingMode(true);
      try {
        const { user } = await sparApi.setActiveMode(token, targetMode);
        leaveCurrentSocketPresence();
        const updated = toPublicCard(user, myCoordsRef.current ?? BROOKLYN_CENTER);
        setCurrentUser(updated);

        if (targetMode === "USER") {
          setMyCoords(null);
          setGeoStatus("PAUSED (USER MODE)");
          void refreshLiveMatchesRef.current(token);
        } else if (targetMode === "FIGHTER") {
          setActiveTab("radar");
          const sock = getSparSocket();
          if (sock?.connected && myCoordsRef.current && isOnlineRef.current) {
            sock.emit("radar:ping", myCoordsRef.current);
          }
        } else if (targetMode === "WATCHER") {
          setActiveTab("watchers");
        }
        showToast(`SWITCHED TO ${targetMode} MODE`);
      } catch (err) {
        showToast(err instanceof Error ? err.message.toUpperCase() : "MODE SWITCH FAILED");
      } finally {
        setSwitchingMode(false);
      }
    },
    [currentUser, mode, token, showToast]
  );

  const handleUpdateProfile = useCallback(
    async (payload: {
      heightCm: number;
      weightKg: number;
      fightingStyle: string;
      city: string;
    }) => {
      if (!currentUser) return;
      if (mode === "demo") {
        setCurrentUser({
          ...currentUser,
          heightCm: payload.heightCm,
          weightKg: payload.weightKg,
          fightingStyle: payload.fightingStyle,
          city: payload.city,
        });
        showToast("PROFILE STATS UPDATED (DEMO)");
        return;
      }
      if (!token) throw new Error("Not authenticated");

      const prevCity = currentUser.city;
      const { user } = await sparApi.updateProfile(token, payload);
      const updated = toPublicCard(user, myCoordsRef.current ?? BROOKLYN_CENTER);
      setCurrentUser(updated);

      // Refresh city leaderboard/status immediately if city changed
      if (updated.city !== prevCity) {
        void refreshCityDataRef.current(token, updated.city);
      }

      // Re-ping live radar so other fighters immediately see updated height/weight/style
      const sock = getSparSocket();
      if (
        sock?.connected &&
        myCoordsRef.current &&
        updated.activeMode === "FIGHTER" &&
        isOnlineRef.current
      ) {
        sock.emit("radar:ping", myCoordsRef.current);
      }

      showToast("PROFILE STATS UPDATED!");
    },
    [currentUser, mode, token, showToast]
  );

  // Rank-gated Watcher graduation (permanently flips accountTag & activeMode -> "WATCHER")
  const handleSubmitWatcherApplication = useCallback(
    async (payload: { experience: string; reason: string; agreedToRules: boolean }) => {
      if (!currentUser) return;
      if (mode === "demo") {
        setCurrentUser({
          ...currentUser,
          accountTag: "WATCHER",
          activeMode: "WATCHER",
          watcherApplication: {
            status: "APPROVED",
            experience: payload.experience,
            reason: payload.reason,
            agreedToRules: payload.agreedToRules,
            submittedAt: new Date().toISOString(),
          },
        });
        setActiveTab("watchers");
        showToast("GRADUATED TO WATCHER HQ (DEMO)!");
        return;
      }
      if (!token) throw new Error("Not authenticated");
      const res = await sparApi.applyForWatcher(token, payload);
      setCurrentUser(toPublicCard(res.user, myCoordsRef.current ?? BROOKLYN_CENTER));
      setActiveTab("watchers");
      // Reconnect Socket.IO so handshake refreshes socket.data.accountTag to "WATCHER"
      const sock = getSparSocket();
      if (sock) {
        sock.disconnect();
        sock.connect();
      }
      const settings = await sparApi.getWatcherSettings(token).catch(() => null);
      if (settings) setWatcherSettings(settings);
      showToast("APPROVED! WELCOME TO WATCHER HQ!");
    },
    [currentUser, mode, token, showToast]
  );

  // Fetch protected Watcher-only settings strictly for WATCHER accounts
  useEffect(() => {
    if (mode !== "live" || !token || currentUser?.accountTag !== "WATCHER") {
      setWatcherSettings(null);
      return;
    }
    let cancelled = false;
    sparApi
      .getWatcherSettings(token)
      .then((settings) => {
        if (!cancelled) setWatcherSettings(settings);
      })
      .catch(() => {
        if (!cancelled) setWatcherSettings(null);
      });
    return () => {
      cancelled = true;
    };
  }, [mode, token, currentUser?.accountTag]);

  // 1. Bootstrap live session when token changes
  useEffect(() => {
    if (!token) {
      setBootstrapping(false);
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const user = await refreshMeRef.current(token);
        if (cancelled) return;
        const sock = getSparSocket();
        const resolvedMode = user.activeMode ?? user.accountTag;
        if (
          sock?.connected &&
          myCoordsRef.current &&
          (user.accountTag === "FIGHTER" || user.accountTag === "WATCHER") &&
          resolvedMode === "FIGHTER" &&
          isOnlineRef.current
        ) {
          sock.emit("radar:ping", myCoordsRef.current);
        }
        await refreshCityDataRef.current(token, user.city);
      } catch (err) {
        if (cancelled) return;
        if (err instanceof ApiError && err.status === 401) {
          handleLogout();
        } else {
          showToastRef.current("COULD NOT REACH BACKEND — CHECK SERVER");
        }
      } finally {
        if (!cancelled) setBootstrapping(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [token, handleLogout]);

  // 2. Socket.IO connection lifecycle — depends strictly on [token] (NO reconnect loop!)
  useEffect(() => {
    if (!token) {
      disconnectSparSocket();
      setSocketConnected(false);
      return;
    }

    const socket = createSparSocket(token);

    socket.on("connect", () => {
      setSocketConnected(true);
      const coords = myCoordsRef.current;
      const user = currentUserRef.current;
      if (coords) {
        if (user?.activeMode === "WATCHER" && user?.accountTag === "WATCHER") {
          if (watcherOnlineRef.current) socket.emit("watcher:ping", coords);
        } else if (
          user?.activeMode === "FIGHTER" &&
          (user?.accountTag === "FIGHTER" || user?.accountTag === "WATCHER") &&
          isOnlineRef.current
        ) {
          socket.emit("radar:ping", coords);
        }
      }
      if (user?.activeMode === "USER") {
        showToastRef.current("CONNECTED TO LIVE STREAM FEED");
      } else {
        showToastRef.current(
          user?.activeMode === "WATCHER"
            ? "CONNECTED TO WATCHER DISPATCH HQ"
            : "CONNECTED TO 10 KM LIVE RADAR"
        );
      }
      // Hydrate fresh live/watching counts on every connect or reconnect
      if (tokenRef.current && user?.city) {
        void refreshCityDataRef.current(tokenRef.current, user.city);
      }
    });

    socket.on("city:status", (payload) => {
      const userCity = currentUserRef.current?.city?.toLowerCase().trim();
      if (userCity === "global" || userCity === "all") {
        if (payload.city === "global") setCityStatus(payload);
        return;
      }
      if (!userCity || payload.city === userCity) {
        setCityStatus(payload);
      }
    });

    socket.on("disconnect", () => {
      setSocketConnected(false);
    });

    socket.on("connect_error", (err) => {
      setSocketConnected(false);
      showToastRef.current(`SOCKET ERROR: ${err.message.toUpperCase()}`);
    });

    socket.on("radar:update", (payload) => {
      const myId = currentUserRef.current?.userId;
      const lbMap = new Map(leaderboardRef.current.map((e) => [e._id, e]));
      const visible = payload.fighters
        .filter((f) => f.userId !== myId)
        .map((f) => normalizeRadarFighter(f, lbMap));

      setFighters(visible);
      setCityStatus((prev) => ({
        ...prev,
        city: payload.city || prev.city,
        fightersOnline: payload.onlineCount,
      }));
      setSelectedFighter((prev) => {
        if (!prev) return visible[0] ?? null;
        return visible.find((f) => f.userId === prev.userId) ?? null;
      });
    });

    socket.on("match:created", ({ matchId, status }) => {
      const opp = pendingChallengeRef.current;
      pendingChallengeRef.current = null;
      if (!opp) return;

      const created: MatchSummary = {
        matchId,
        city: currentUserRef.current?.city ?? DEFAULT_CITY,
        status: (status as MatchSummary["status"]) || "CHALLENGED",
        opponent: {
          userId: opp.userId,
          callSign: opp.callSign,
          avatarUrl: opp.avatarUrl,
          fightingStyle: opp.fightingStyle,
          rank: opp.rank,
          wins: opp.wins,
          losses: opp.losses,
        },
        role: "FIGHTER_A",
        checklist: { ...EMPTY_CHECKLIST },
        fighterAConfirmed: false,
        fighterBConfirmed: false,
        updatedAt: "JUST NOW",
      };
      setMatches((prev) => [created, ...prev.filter((m) => m.matchId !== matchId)]);
      showToastRef.current(`CHALLENGE SENT TO ${opp.callSign}!`);
    });

    socket.on("match:incoming", ({ matchId, challenger }) => {
      const incoming: MatchSummary = {
        matchId,
        city: challenger.city || currentUserRef.current?.city || DEFAULT_CITY,
        status: "CHALLENGED",
        opponent: {
          userId: challenger._id || challenger.id || challenger.callSign,
          callSign: challenger.callSign,
          avatarUrl: resolveAvatarUrl(challenger.avatarUrl, challenger.callSign),
          fightingStyle: challenger.fightingStyle || "FREESTYLE",
          rank: challenger.rank,
          wins: challenger.wins,
          losses: challenger.losses,
        },
        role: "FIGHTER_B",
        checklist: { ...EMPTY_CHECKLIST },
        fighterAConfirmed: false,
        fighterBConfirmed: false,
        updatedAt: "JUST NOW",
      };
      setMatches((prev) => [incoming, ...prev.filter((m) => m.matchId !== matchId)]);
      setActiveModalMatchId(matchId);
      showToastRef.current(`INCOMING CHALLENGE FROM ${challenger.callSign}!`);
    });

    socket.on("match:revealed", ({ matchId, opponent }) => {
      setMatches((prev) =>
        prev.map((m) =>
          m.matchId === matchId
            ? { ...m, status: "AGREED", revealedOpponent: opponent, updatedAt: "JUST NOW" }
            : m
        )
      );
      setActiveModalMatchId(matchId);
      showToastRef.current("MUTUAL FACE REVEAL UNLOCKED!");
    });

    socket.on("match:searching_watcher", ({ matchId }) => {
      setMatches((prev) =>
        prev.map((m) =>
          m.matchId === matchId
            ? { ...m, status: "SEARCHING_WATCHER", updatedAt: "JUST NOW" }
            : m
        )
      );
      setActiveModalMatchId((curr) => (curr === matchId ? null : curr));
      showToastRef.current("AUTO-DISPATCHING CLOSEST WATCHER…");
    });

    socket.on("match:watcher_assigned", ({ matchId, watcherCallSign, watcherCoords }) => {
      setMatches((prev) =>
        prev.map((m) =>
          m.matchId === matchId
            ? {
              ...m,
              watcherCallSign,
              watcherCoords: watcherCoords ?? m.watcherCoords ?? null,
              updatedAt: "JUST NOW",
            }
            : m
        )
      );
      showToastRef.current(`WATCHER ${watcherCallSign} IS HEADING YOUR WAY!`);
    });

    socket.on("match:watcher_unavailable", ({ message }) => {
      showToastRef.current(message.toUpperCase());
    });

    socket.on("watcher:location_update", ({ matchId, watcherCallSign, lat, lng }) => {
      setMatches((prev) =>
        prev.map((m) =>
          m.matchId === matchId
            ? {
              ...m,
              watcherCallSign,
              watcherCoords: { lat, lng },
              updatedAt: "MOVING LIVE",
            }
            : m
        )
      );
    });

    socket.on("match:locked", ({ matchId, locationPin }) => {
      setMatches((prev) =>
        prev.map((m) =>
          m.matchId === matchId
            ? { ...m, status: "LOCKED", locationPin, updatedAt: "JUST NOW" }
            : m
        )
      );
      setClaimedMatch((curr) =>
        curr && curr.matchId === matchId ? { ...curr, status: "LOCKED", locationPin } : curr
      );
      const activeCity = currentUserRef.current?.city;
      if (activeCity && tokenRef.current) {
        void refreshCityDataRef.current(tokenRef.current, activeCity);
      }
      showToastRef.current(`LOCATION LOCKED: ${locationPin.label ?? "PIN SET"}`);
    });

    socket.on("match:live", ({ matchId }) => {
      setMatches((prev) =>
        prev.map((m) =>
          m.matchId === matchId ? { ...m, status: "LIVE", updatedAt: "LIVE" } : m
        )
      );
      setClaimedMatch((curr) =>
        curr && curr.matchId === matchId ? { ...curr, status: "LIVE" } : curr
      );
      const activeCity = currentUserRef.current?.city;
      if (activeCity && tokenRef.current) {
        void refreshCityDataRef.current(tokenRef.current, activeCity);
      }
      showToastRef.current("MATCH IS NOW LIVE!");
    });

    socket.on("match:stream_status", ({ matchId, isLive, startedAt, watcherCallSign }) => {
      setClaimedMatch((curr) =>
        curr && curr.matchId === matchId
          ? { ...curr, stream: { isLive, startedAt, watcherCallSign } }
          : curr
      );
      setMatches((prev) =>
        prev.map((m) =>
          m.matchId === matchId
            ? { ...m, stream: { isLive, startedAt, watcherCallSign } }
            : m
        )
      );
      if (isLive) {
        setLiveStreamBanner({ matchId, watcherCallSign });
        showToastRef.current(`WATCHER ${watcherCallSign ?? ""} WENT LIVE ON SPAR!`);
      } else {
        setLiveStreamBanner((curr) => (curr?.matchId === matchId ? null : curr));
        showToastRef.current("LIVE STREAM ENDED");
      }
      if (tokenRef.current) {
        void refreshLiveMatchesRef.current(tokenRef.current);
        const activeCity = currentUserRef.current?.city;
        if (activeCity) void refreshCityDataRef.current(tokenRef.current, activeCity);
      }
    });

    socket.on("match:completed", ({ matchId, outcome }) => {
      setMatches((prev) => {
        const target = prev.find((m) => m.matchId === matchId);
        if (target) {
          setHistory((h) => [
            { ...target, status: "COMPLETED", outcome, updatedAt: "JUST NOW" },
            ...h,
          ]);
          setChallengedIds((ids) => {
            const next = new Set(ids);
            next.delete(target.opponent.userId);
            return next;
          });
        }
        return prev.filter((m) => m.matchId !== matchId);
      });
      setClaimedMatch((curr) => (curr && curr.matchId === matchId ? null : curr));
      setLiveMatches((prev) => prev.filter((m) => m.matchId !== matchId));
      setLiveStreamBanner((curr) => (curr?.matchId === matchId ? null : curr));
      if (tokenRef.current) {
        void refreshLiveMatchesRef.current(tokenRef.current);
        void refreshMeRef.current(tokenRef.current);
        const activeCity = currentUserRef.current?.city;
        if (activeCity) void refreshCityDataRef.current(tokenRef.current, activeCity);
      }
      showToastRef.current(`MATCH COMPLETED: ${outcome.replace(/_/g, " ")}`);
    });

    socket.on("match:cancelled", ({ matchId }) => {
      setMatches((prev) => {
        const target = prev.find((m) => m.matchId === matchId);
        if (target) {
          setHistory((h) => [
            { ...target, status: "CANCELLED", updatedAt: "JUST NOW" },
            ...h,
          ]);
          setChallengedIds((ids) => {
            const next = new Set(ids);
            next.delete(target.opponent.userId);
            return next;
          });
        }
        return prev.filter((m) => m.matchId !== matchId);
      });
      setClaimedMatch((curr) => (curr && curr.matchId === matchId ? null : curr));
      setDispatchOffer((curr) => (curr?.matchId === matchId ? null : curr));
      setActiveModalMatchId((curr) => (curr === matchId ? null : curr));
      setLiveMatches((prev) => prev.filter((m) => m.matchId !== matchId));
      setLiveStreamBanner((curr) => (curr?.matchId === matchId ? null : curr));
      if (tokenRef.current) {
        void refreshLiveMatchesRef.current(tokenRef.current);
        const activeCity = currentUserRef.current?.city;
        if (activeCity) void refreshCityDataRef.current(tokenRef.current, activeCity);
      }
      showToastRef.current("MATCH CANCELLED");
    });

    socket.on("match:error", ({ error }) => {
      pendingChallengeRef.current = null;
      showToastRef.current(error.toUpperCase());
    });

    socket.on("watcher:status", ({ online }) => {
      setWatcherOnline(online);
    });

    socket.on("watcher:dispatch_offer", (offer) => {
      setDispatchOffer(offer);
      showToastRef.current(`DISPATCH OFFER: ${offer.distanceKm.toFixed(2)} KM AWAY!`);
    });

    socket.on("watcher:dispatch_expired", ({ matchId }) => {
      setDispatchOffer((curr) => (curr?.matchId === matchId ? null : curr));
      showToastRef.current("DISPATCH OFFER EXPIRED — ROLLED TO NEXT WATCHER");
    });

    socket.on("watcher:dispatch_declined", ({ matchId }) => {
      setDispatchOffer((curr) => (curr?.matchId === matchId ? null : curr));
      showToastRef.current("OFFER DECLINED — SENT TO NEXT CLOSEST WATCHER");
    });

    socket.on("watcher:claimed", ({ matchId, city, status, dossier }) => {
      setDispatchOffer(null);
      setClaimedMatch({
        matchId,
        city,
        status,
        opponent: {
          userId: dossier?.fighterA.userId ?? "bout-fighters",
          callSign: dossier
            ? `${dossier.fighterA.callSign} VS ${dossier.fighterB.callSign}`
            : "CLAIMED BOUT",
          avatarUrl: resolveAvatarUrl(
            dossier?.fighterA.avatarUrl,
            dossier?.fighterA.callSign ?? matchId
          ),
          fightingStyle: "1V1 SPAR",
          rank: dossier?.fighterA.rank ?? 1000,
          wins: dossier?.fighterA.wins ?? 0,
          losses: dossier?.fighterA.losses ?? 0,
        },
        role: "WATCHER",
        dossier,
        checklist: { ...EMPTY_CHECKLIST },
        stream: { isLive: false },
        fighterAConfirmed: true,
        fighterBConfirmed: true,
        updatedAt: "JUST NOW",
      });
      setActiveTab("watchers");
      showToastRef.current("DOSSIER UNLOCKED — LOCK NEUTRAL LOCATION PIN");
    });

    socket.on("watcher:error", ({ error }) => {
      showToastRef.current(error.toUpperCase());
    });

    socket.connect();

    // Heartbeat ping every 15s so stationary fighters stay visible after backend restarts or reconnects
    const heartbeatId = window.setInterval(() => {
      if (!socket.connected) return;
      const coords = myCoordsRef.current;
      const user = currentUserRef.current;
      if (!coords || !user) return;

      if (user.activeMode === "WATCHER" && user.accountTag === "WATCHER") {
        if (watcherOnlineRef.current) socket.emit("watcher:ping", coords);
      } else if (
        user.activeMode === "FIGHTER" &&
        (user.accountTag === "FIGHTER" || user.accountTag === "WATCHER") &&
        isOnlineRef.current
      ) {
        socket.emit("radar:ping", coords);
      }
    }, 15000);

    return () => {
      window.clearInterval(heartbeatId);
      disconnectSparSocket();
      setSocketConnected(false);
    };
  }, [token]);

  // 3. Continuous live GPS tracking — STOPS completely whenever activeMode === "USER"
  useEffect(() => {
    if (mode !== "live" || !token || !currentUser) return;
    if (currentUser.activeMode === "USER") {
      setGeoStatus("PAUSED (USER MODE)");
      setMyCoords(null);
      return;
    }
    if (!("geolocation" in navigator)) {
      setGeoStatus("GPS UNSUPPORTED");
      return;
    }

    setGeoStatus("ACQUIRING GPS…");
    let activeWatchId: number | null = null;
    let fellBackToLowAccuracy = false;

    const handlePosition = (position: GeolocationPosition) => {
      const coords: Coordinates = {
        lat: position.coords.latitude,
        lng: position.coords.longitude,
      };
      setMyCoords(coords);
      setGeoStatus("LIVE GPS");

      const socket = getSparSocket();
      if (!socket?.connected) return;
      const user = currentUserRef.current;
      if (user?.activeMode === "WATCHER" && user?.accountTag === "WATCHER") {
        if (watcherOnlineRef.current) {
          socket.emit("watcher:ping", coords);
        }
      } else if (
        user?.activeMode === "FIGHTER" &&
        (user?.accountTag === "FIGHTER" || user?.accountTag === "WATCHER") &&
        isOnlineRef.current
      ) {
        socket.emit("radar:ping", coords);
      }
    };

    const startWatch = (highAccuracy: boolean) => {
      if (activeWatchId !== null) {
        navigator.geolocation.clearWatch(activeWatchId);
      }
      activeWatchId = navigator.geolocation.watchPosition(
        handlePosition,
        (err) => {
          // On desktop/indoor Wi-Fi, highAccuracy often times out — fall back smoothly
          if (highAccuracy && !fellBackToLowAccuracy && err.code !== 1) {
            fellBackToLowAccuracy = true;
            startWatch(false);
            return;
          }
          setGeoStatus(err.code === 1 ? "GPS DENIED" : "GPS UNAVAILABLE");
        },
        {
          enableHighAccuracy: highAccuracy,
          maximumAge: highAccuracy ? 5000 : 15000,
          timeout: highAccuracy ? 10000 : 15000,
        }
      );
    };

    startWatch(true);

    return () => {
      if (activeWatchId !== null) {
        navigator.geolocation.clearWatch(activeWatchId);
      }
    };
  }, [mode, token, currentUser?.activeMode, currentUser?.accountTag]);

  const displayedCityStatus = useMemo(() => {
    if (mode === "demo") {
      return {
        ...cityStatus,
        fightersOnline: isOnline ? cityStatus.fightersOnline : cityStatus.fightersOnline - 1,
      };
    }
    return cityStatus;
  }, [mode, cityStatus, isOnline]);

  const trackedWatcherMatch = useMemo(
    () =>
      matches.find(
        (m) =>
          m.role !== "WATCHER" &&
          Boolean(m.watcherCallSign) &&
          ["SEARCHING_WATCHER", "LOCKED", "LIVE"].includes(m.status)
      ) ?? null,
    [matches]
  );

  const handleSelectFighterById = (userId: string) => {
    const found = fighters.find((f) => f.userId === userId);
    if (found) {
      setSelectedFighter(found);
      if (!isInWatcherMode) setActiveTab("radar");
    } else {
      showToast("FIGHTER IS CURRENTLY OUTSIDE 10 KM RADAR");
    }
  };

  const handleChallenge = (fighter: PublicFighterCard) => {
    if (challengedIds.has(fighter.userId) || fighter.userId === currentUser?.userId) return;

    if (mode === "live") {
      const socket = getSparSocket();
      if (!socket?.connected) {
        showToast("NOT CONNECTED TO LIVE SERVER");
        return;
      }
      pendingChallengeRef.current = fighter;
      setChallengedIds((prev) => new Set(prev).add(fighter.userId));
      socket.emit("match:challenge", { opponentId: fighter.userId });
      return;
    }

    setChallengedIds((prev) => new Set(prev).add(fighter.userId));
    setMatches((prev) => [
      {
        matchId: `m-bk-${Math.floor(820 + Math.random() * 170)}`,
        city: DEFAULT_CITY,
        status: "CHALLENGED",
        opponent: {
          userId: fighter.userId,
          callSign: fighter.callSign,
          avatarUrl: fighter.avatarUrl,
          fightingStyle: fighter.fightingStyle,
          rank: fighter.rank,
          wins: fighter.wins,
          losses: fighter.losses,
        },
        role: "FIGHTER_A",
        checklist: { ...EMPTY_CHECKLIST },
        fighterAConfirmed: false,
        fighterBConfirmed: false,
        updatedAt: "JUST NOW",
      },
      ...prev,
    ]);
    showToast(`CHALLENGE SENT TO ${fighter.callSign}!`);
  };

  const handleAcceptMatch = (matchId: string) => {
    if (mode === "live") {
      getSparSocket()?.emit("match:accept", { matchId });
      return;
    }
    showToast("ACCEPTED (DEMO MODE)");
  };

  const handleConfirmMatch = (matchId: string) => {
    if (mode === "live") {
      getSparSocket()?.emit("match:confirm", { matchId });
      showToast("CONFIRMATION SENT — WAITING ON OPPONENT");
      setActiveModalMatchId(null);
      return;
    }
    showToast("CONFIRMED (DEMO MODE)");
  };

  const handleCancelMatch = (matchId: string) => {
    if (mode === "live") {
      getSparSocket()?.emit("match:cancel", { matchId });
      return;
    }
    const target = matches.find((m) => m.matchId === matchId);
    if (!target) return;
    setMatches((prev) => prev.filter((m) => m.matchId !== matchId));
    setHistory((prev) => [{ ...target, status: "CANCELLED", updatedAt: "JUST NOW" }, ...prev]);
    setChallengedIds((prev) => {
      const next = new Set(prev);
      next.delete(target.opponent.userId);
      return next;
    });
    setActiveModalMatchId(null);
    showToast(`MATCH WITH ${target.opponent.callSign} CANCELLED`);
  };

  const handleToggleOnline = () => {
    const next = !isOnline;
    setIsOnline(next);

    if (modeRef.current === "live") {
      const socket = getSparSocket();
      if (next) {
        if (myCoordsRef.current) {
          socket?.emit("radar:ping", myCoordsRef.current);
        }
        showToast("BACK ONLINE [10 KM RADAR]");
      } else {
        socket?.emit("radar:leave");
        showToast("RADAR PAUSED (HIDDEN)");
      }
      return;
    }
    showToast(next ? "BACK ONLINE [1V1]" : "RADAR PAUSED (HIDDEN)");
  };

  const handleToggleWatcher = () => {
    const next = !watcherOnline;
    if (mode === "live") {
      const sock = getSparSocket();
      if (!sock?.connected) {
        showToast("CONNECT TO SERVER FIRST");
        return;
      }
      setWatcherOnline(next);
      sock.emit("watcher:toggle", { online: next });
      if (next && myCoordsRef.current) {
        sock.emit("watcher:ping", myCoordsRef.current);
      }
      showToast(next ? "WATCHER DUTY: ONLINE" : "WATCHER DUTY: OFF");
      return;
    }
    setWatcherOnline(next);
    showToast(next ? "WATCHER DUTY: ON (DEMO)" : "WATCHER DUTY: OFF (DEMO)");
  };

  const handlePingRadar = () => {
    const sock = getSparSocket();
    if (!sock?.connected) {
      showToast("SOCKET DISCONNECTED");
      return;
    }
    if (!myCoordsRef.current) {
      showToast("WAITING FOR GPS FIX…");
      return;
    }
    if (isInWatcherMode) {
      sock.emit("watcher:ping", myCoordsRef.current);
      showToast("WATCHER GPS PING SENT!");
    } else {
      sock.emit("radar:ping", myCoordsRef.current);
      showToast("RADAR PING SENT!");
    }
  };

  if (bootstrapping) {
    return (
      <div className="h-[100dvh] w-full bg-[#12132A] flex items-center justify-center p-4">
        <div className="comic-panel-lg bg-[#FFE600] px-6 py-4 flex items-center gap-3 font-display text-[16px] font-bold uppercase">
          <RefreshCw className="w-5 h-5 animate-spin" strokeWidth={2.8} />
          RESTORING FIGHTER SESSION…
        </div>
      </div>
    );
  }

  if (!currentUser) {
    if (authView === "landing") {
      return (
        <LandingPage
          onLogin={() => setAuthView("login")}
          onSignup={() => setAuthView("signup")}
        />
      );
    }
    return (
      <AuthScreen
        initialMode={authView}
        onBack={() => setAuthView("landing")}
        onAuthenticated={handleAuthenticated}
        onEnterDemo={handleEnterDemo}
      />
    );
  }

  // Dedicated watch-only dashboard whenever activeMode === "USER"
  if (isInUserMode) {
    return (
      <UserDashboard
        authToken={token}
        currentUser={currentUser}
        liveMatches={liveMatches}
        leaderboard={leaderboard}
        mode={mode}
        socketConnected={socketConnected}
        loadingLive={loadingLive}
        switchingMode={switchingMode}
        onRefreshLive={() => {
          if (token) void refreshLiveMatches(token);
        }}
        onSwitchMode={handleSwitchMode}
        onLogout={handleLogout}
      />
    );
  }

  const activeModalMatch =
    matches.find((m) => m.matchId === activeModalMatchId) ?? null;

  const assignedWatcherMarker =
    trackedWatcherMatch?.watcherCallSign && trackedWatcherMatch?.watcherCoords
      ? {
        callSign: trackedWatcherMatch.watcherCallSign,
        coords: trackedWatcherMatch.watcherCoords,
      }
      : null;

  return (
    <div className="h-[100dvh] w-full flex flex-col bg-[#12132A] overflow-hidden">
      <Navbar
        activeTab={isInWatcherMode && activeTab === "radar" ? "watchers" : activeTab}
        onSelectTab={setActiveTab}
        currentUser={currentUser}
        city={currentUser.city}
        activeMatchCount={matches.length}
        isOnline={isOnline}
        mode={mode}
        socketConnected={socketConnected}
        onLogout={handleLogout}
        onSwitchMode={handleSwitchMode}
        switchingMode={switchingMode}
        onToggleOnline={handleToggleOnline}
      />

      <main className="relative flex-1 min-h-0 w-full overflow-hidden">
        {/* DEDICATED WATCHER INTERFACE (only when activeMode === "WATCHER") */}
        {isInWatcherMode &&
          (activeTab === "watchers" || activeTab === "radar" || activeTab === "matches") && (
            <WatcherDashboard
              authToken={token}
              currentUser={currentUser}
              cityStatus={displayedCityStatus}
              watcherOnline={watcherOnline}
              socketConnected={socketConnected}
              geoStatus={geoStatus}
              userCoords={myCoords ?? BROOKLYN_CENTER}
              watcherSettings={watcherSettings}
              dispatchOffer={dispatchOffer}
              claimedMatch={claimedMatch}
              onToggleWatcher={handleToggleWatcher}
              onPingWatcher={handlePingRadar}
              onAcceptOffer={(matchId) =>
                getSparSocket()?.emit("watcher:accept", { matchId })
              }
              onDeclineOffer={(matchId) =>
                getSparSocket()?.emit("watcher:decline", { matchId })
              }
              onSetLocation={(matchId, lat, lng, label) =>
                getSparSocket()?.emit("watcher:set_location", {
                  matchId,
                  lat,
                  lng,
                  label,
                })
              }
              onStartMatch={(matchId, checklist: MatchChecklist) =>
                getSparSocket()?.emit("watcher:start_match", { matchId, checklist })
              }
              onStreamStart={(matchId) =>
                getSparSocket()?.emit("watcher:stream_start", { matchId })
              }
              onStreamStop={(matchId) =>
                getSparSocket()?.emit("watcher:stream_stop", { matchId })
              }
              onSubmitResult={(matchId, outcome: MatchOutcome) =>
                getSparSocket()?.emit("watcher:submit_result", { matchId, outcome })
              }
            />
          )}

        {/* STANDARD FIGHTER RADAR (for FIGHTER or WATCHER currently in FIGHTER mode) */}
        {!isInWatcherMode && activeTab === "radar" && (
          <div className="relative w-full h-full">
            <RadarMap
              fighters={fighters}
              center={BROOKLYN_CENTER}
              myCoords={myCoords}
              myAvatarUrl={currentUser.avatarUrl}
              myCallSign={currentUser.callSign}
              currentUserId={currentUser.userId}
              selectedFighterId={selectedFighter?.userId ?? null}
              onSelectFighter={(fighter) => setSelectedFighter(fighter)}
              onlineCount={displayedCityStatus.fightersOnline}
              isLiveMode={mode === "live"}
              socketConnected={socketConnected}
              assignedWatcher={assignedWatcherMarker}
              meetupPin={trackedWatcherMatch?.locationPin ?? null}
            />

            {trackedWatcherMatch && (
              <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 max-w-[92vw] lg:max-w-[520px] bg-[#00F0FF] border-[3px] border-black shadow-[4px_4px_0px_#000] px-3.5 py-2 flex items-center gap-3">
                <div className="w-8 h-8 bg-[#FFE600] border-2 border-black flex items-center justify-center shrink-0">
                  <Glasses className="w-5 h-5 text-black" strokeWidth={2.6} />
                </div>
                <div className="min-w-0 leading-tight font-display uppercase">
                  <div className="text-[12px] font-bold text-black truncate">
                    WATCHER {trackedWatcherMatch.watcherCallSign} ASSIGNED
                  </div>
                  <div className="text-[10px] font-bold text-black/80 flex items-center gap-1.5 truncate">
                    <MapPin className="w-3 h-3 text-[#FF3366]" />
                    {trackedWatcherMatch.locationPin?.label ??
                      (trackedWatcherMatch.watcherCoords
                        ? "EN ROUTE (LIVE GPS TRACKING)"
                        : "SELECTING NEUTRAL LOCATION")}
                  </div>
                </div>
                {trackedWatcherMatch.stream?.isLive && (
                  <span className="bg-[#FF3366] text-white border-2 border-black px-2 py-0.5 font-display text-[10px] font-bold uppercase shrink-0 animate-pulse flex items-center gap-1">
                    <Video className="w-3 h-3" />
                    LIVE
                  </span>
                )}
              </div>
            )}

            <div className="hidden lg:flex pointer-events-none absolute top-3 bottom-3 left-3 z-20 items-start">
              <div className="pointer-events-auto max-h-full flex">
                <CitySidebar
                  cityStatus={displayedCityStatus}
                  leaderboard={leaderboard}
                  selectedUserId={selectedFighter?.userId ?? null}
                  onSelectFighter={handleSelectFighterById}
                  onViewAllLeaderboard={() => setActiveTab("leaderboard")}
                />
              </div>
            </div>

            {selectedFighter && (
              <div className="fixed lg:absolute bottom-[62px] lg:bottom-5 left-0 right-0 lg:left-auto lg:right-5 z-30 lg:z-20 pointer-events-auto">
                <OpponentCard
                  fighter={selectedFighter}
                  onClose={() => setSelectedFighter(null)}
                  onChallenge={handleChallenge}
                  isChallenged={challengedIds.has(selectedFighter.userId)}
                />
              </div>
            )}
          </div>
        )}

        {!isInWatcherMode && activeTab === "matches" && (
          <MatchesView
            matches={matches}
            onCancelMatch={handleCancelMatch}
            onAcceptMatch={handleAcceptMatch}
            onConfirmMatch={handleConfirmMatch}
            onOpenMatchModal={(id) => setActiveModalMatchId(id)}
          />
        )}

        {activeTab === "leaderboard" && (
          <LeaderboardView
            city={currentUser.city}
            entries={leaderboard}
            onSelectFighter={handleSelectFighterById}
          />
        )}

        {!isInWatcherMode && !isWatcherAccount && activeTab === "watchers" && (
          <WatcherApplication
            currentUser={currentUser}
            cityStatus={displayedCityStatus}
            mode={mode}
            onSubmitApplication={handleSubmitWatcherApplication}
          />
        )}

        {activeTab === "history" && <HistoryView history={history} />}

        {activeTab === "profile" && (
          <ProfileView
            currentUser={currentUser}
            mode={mode}
            socketConnected={socketConnected}
            geoStatus={geoStatus}
            onPingRadar={handlePingRadar}
            onLogout={handleLogout}
            onUpdateProfile={handleUpdateProfile}
          />
        )}

        {activeModalMatch && (
          <MatchFlowModal
            match={activeModalMatch}
            onAccept={handleAcceptMatch}
            onConfirm={handleConfirmMatch}
            onCancel={handleCancelMatch}
            onDismiss={() => setActiveModalMatchId(null)}
          />
        )}

        {liveStreamBanner && !trackedWatcherMatch && (
          <div className="fixed bottom-[72px] lg:bottom-4 left-3 z-40 bg-[#FF3366] text-white border-[3px] border-black shadow-[4px_4px_0px_#000] px-3 py-1.5 font-display text-[11px] font-bold uppercase flex items-center gap-2 animate-pulse">
            <Video className="w-4 h-4" />
            LIVE STREAM: {liveStreamBanner.watcherCallSign ?? "WATCHER"} (#
            {liveStreamBanner.matchId.slice(-6).toUpperCase()})
          </div>
        )}

        {toast && (
          <div
            role="status"
            aria-live="polite"
            className="fixed top-[68px] lg:top-[84px] left-1/2 -translate-x-1/2 z-50 bg-[#FFE600] text-black border-[3px] border-black shadow-[4px_4px_0px_#000] px-4 py-2 font-display text-[13px] font-bold uppercase tracking-[0.05em] flex items-center gap-2 whitespace-nowrap max-w-[92vw] overflow-hidden text-ellipsis"
          >
            <Zap className="w-4 h-4 fill-black shrink-0" />
            <span className="truncate">{toast}</span>
          </div>
        )}
      </main>
    </div>
  );
}