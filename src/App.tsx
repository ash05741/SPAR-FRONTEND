import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Glasses, MapPin, RefreshCw, Video, Zap } from "lucide-react";
import { Navbar } from "./components/Navbar";
import { CitySidebar } from "./components/CitySidebar";
import { RadarMap } from "./components/RadarMap";
import { OpponentCard } from "./components/OpponentCard";
import { AuthScreen } from "./components/AuthScreen";
import { MatchFlowModal } from "./components/MatchFlowModal";
import { WatcherDashboard } from "./components/WatcherDashboard";
import {
  HistoryView,
  LeaderboardView,
  MatchesView,
  ProfileView,
  WatchersView,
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
  BackendRadarFighter,
  BackendUser,
  CityStatus,
  ConnectionMode,
  Coordinates,
  DispatchOffer,
  LeaderboardEntry,
  MatchChecklist,
  MatchOutcome,
  MatchSummary,
  NavTab,
  PublicFighterCard,
  WatcherAvailableMatch,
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
    heightCm: user.heightCm,
    weightKg: user.weightKg,
    fightingStyle: user.fightingStyle || "FREESTYLE",
    rank: user.rank,
    xp: user.xp,
    wins: user.wins,
    losses: user.losses,
    totalMatches: user.totalMatches,
    watcherTier: user.watcherTier,
    accountTag: user.accountTag ?? "FIGHTER",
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
  const [mode, setMode] = useState<ConnectionMode>("live");
  const [bootstrapping, setBootstrapping] = useState<boolean>(Boolean(token));

  const [activeTab, setActiveTab] = useState<NavTab>("radar");
  const [isOnline, setIsOnline] = useState(true);
  const [socketConnected, setSocketConnected] = useState(false);
  const [geoStatus, setGeoStatus] = useState("CITY DEFAULT");
  const [userCoords, setUserCoords] = useState<Coordinates>(BROOKLYN_CENTER);

  const [currentUser, setCurrentUser] = useState<PublicFighterCard | null>(null);
  const [fighters, setFighters] = useState<PublicFighterCard[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [cityStatus, setCityStatus] = useState<CityStatus>({
    city: DEFAULT_CITY,
    fightersOnline: 0,
    liveSpars: 0,
    watchersDispatched: 0,
  });

  const [selectedFighter, setSelectedFighter] = useState<PublicFighterCard | null>(null);
  const [matches, setMatches] = useState<MatchSummary[]>([]);
  const [history, setHistory] = useState<MatchSummary[]>([]);
  const [challengedIds, setChallengedIds] = useState<Set<string>>(() => new Set());
  const [activeModalMatchId, setActiveModalMatchId] = useState<string | null>(null);
  const [promoting, setPromoting] = useState(false);

  // Watcher-side state
  const [watcherOnline, setWatcherOnline] = useState(false);
  const [watcherQueue] = useState<WatcherAvailableMatch[]>([]);
  const [dispatchOffer, setDispatchOffer] = useState<DispatchOffer | null>(null);
  const [claimedMatch, setClaimedMatch] = useState<MatchSummary | null>(null);

  // Live city stream notification banner
  const [liveStreamBanner, setLiveStreamBanner] = useState<{
    matchId: string;
    watcherCallSign?: string;
  } | null>(null);

  const [toast, setToast] = useState<string | null>(null);

  const pendingChallengeRef = useRef<PublicFighterCard | null>(null);
  const leaderboardRef = useRef<LeaderboardEntry[]>([]);
  leaderboardRef.current = leaderboard;
  const userCoordsRef = useRef<Coordinates>(userCoords);
  userCoordsRef.current = userCoords;
  const toastTimerRef = useRef<number | null>(null);

  const isWatcherAccount = currentUser?.accountTag === "WATCHER";

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToast((curr) => (curr === message ? null : curr));
    }, 3400);
  }, []);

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
          showToast("SESSION EXPIRED — PLEASE SIGN IN AGAIN");
        }
      }
    },
    [showToast]
  );

  const refreshMe = useCallback(async (authToken: string) => {
    const { user } = await sparApi.getMe(authToken);
    const card = toPublicCard(user, userCoordsRef.current);
    setCurrentUser(card);
    if (card.accountTag === "WATCHER") {
      setActiveTab((tab) => (tab === "radar" || tab === "matches" ? "watchers" : tab));
    }
    return user;
  }, []);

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
    setDispatchOffer(null);
    setClaimedMatch(null);
    setLiveStreamBanner(null);
    setActiveModalMatchId(null);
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
    setMode("demo");
    setBootstrapping(false);
    setCurrentUser({ ...CURRENT_USER, accountTag: "FIGHTER" });
    setFighters(MOCK_FIGHTERS);
    setLeaderboard(MOCK_LEADERBOARD);
    setCityStatus(MOCK_CITY_STATUS);
    setSelectedFighter(MOCK_FIGHTERS[0] ?? null);
    setMatches(MOCK_ACTIVE_MATCHES);
    setHistory(MOCK_HISTORY);
    setGeoStatus("DEMO (BROOKLYN)");
    setUserCoords(BROOKLYN_CENTER);
    setActiveTab("radar");
    showToast("OFFLINE DEMO MODE ACTIVE");
  }, [showToast]);

  // Graduate Fighter (watcherTier >= 1) -> Dedicated WATCHER account
  const handlePromoteToWatcher = useCallback(async () => {
    if (!currentUser) return;
    if (mode === "demo") {
      setCurrentUser({ ...currentUser, accountTag: "WATCHER" });
      setActiveTab("watchers");
      showToast("GRADUATED TO WATCHER (DEMO MODE)!");
      return;
    }
    if (!token) return;

    setPromoting(true);
    try {
      const { user } = await sparApi.promoteToWatcher(token);
      setCurrentUser(toPublicCard(user, userCoordsRef.current));
      setActiveTab("watchers");
      setWatcherOnline(true);
      showToast("GRADUATED TO WATCHER HQ!");
    } catch (err) {
      showToast(err instanceof Error ? err.message.toUpperCase() : "PROMOTION FAILED");
    } finally {
      setPromoting(false);
    }
  }, [currentUser, mode, token, showToast]);

  // 1. Bootstrap live session when a JWT token is present
  useEffect(() => {
    if (mode !== "live" || !token) {
      setBootstrapping(false);
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const user = await refreshMe(token);
        if (cancelled) return;
        await refreshCityData(token, user.city);
      } catch (err) {
        if (cancelled) return;
        if (err instanceof ApiError && err.status === 401) {
          handleLogout();
        } else {
          showToast("COULD NOT REACH BACKEND — CHECK SERVER");
        }
      } finally {
        if (!cancelled) setBootstrapping(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [mode, token, refreshMe, refreshCityData, handleLogout, showToast]);

  // 2. Acquire browser geolocation in live mode (falls back cleanly to BROOKLYN_CENTER)
  useEffect(() => {
    if (mode !== "live" || !currentUser) return;
    if (!("geolocation" in navigator)) {
      setGeoStatus("UNSUPPORTED (DEFAULT)");
      return;
    }

    setGeoStatus("LOCATING…");
    const onSuccess = (pos: GeolocationPosition) => {
      const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
      setUserCoords(coords);
      setGeoStatus("LIVE GPS");
      const sock = getSparSocket();
      if (!sock?.connected) return;
      if (currentUser.accountTag === "WATCHER") {
        if (watcherOnline) sock.emit("watcher:ping", coords);
      } else if (isOnline) {
        sock.emit("radar:ping", coords);
      }
    };
    const onError = () => {
      setGeoStatus("DENIED (CITY DEFAULT)");
    };

    navigator.geolocation.getCurrentPosition(onSuccess, onError, {
      enableHighAccuracy: false,
      timeout: 8000,
    });
    const watchId = navigator.geolocation.watchPosition(onSuccess, onError, {
      enableHighAccuracy: false,
      maximumAge: 15000,
    });

    return () => {
      navigator.geolocation.clearWatch(watchId);
    };
  }, [mode, currentUser?.userId, currentUser?.accountTag, isOnline, watcherOnline]);

  // 3. Connect Socket.IO & register all live event handlers
  useEffect(() => {
    if (mode !== "live" || !token || !currentUser || !isOnline) {
      if (mode === "live") {
        disconnectSparSocket();
        setSocketConnected(false);
      }
      return;
    }

    const socket = createSparSocket(token);
    const currentUserId = currentUser.userId;
    const currentCity = currentUser.city;
    const isWatcher = currentUser.accountTag === "WATCHER";

    socket.on("connect", () => {
      setSocketConnected(true);
      if (isWatcher) {
        if (watcherOnline) {
          socket.emit("watcher:ping", userCoordsRef.current);
        }
        showToast("CONNECTED TO WATCHER DISPATCH HQ");
      } else {
        socket.emit("radar:ping", userCoordsRef.current);
        showToast("CONNECTED TO LIVE RADAR");
      }
    });

    socket.on("disconnect", () => {
      setSocketConnected(false);
    });

    socket.on("connect_error", (err) => {
      setSocketConnected(false);
      showToast(`SOCKET ERROR: ${err.message.toUpperCase()}`);
    });

    socket.on("radar:update", (payload) => {
      const lbMap = new Map(leaderboardRef.current.map((e) => [e._id, e]));
      const visible = payload.fighters
        .filter((f) => f.userId !== currentUserId)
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
        city: currentCity,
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
      showToast(`CHALLENGE SENT TO ${opp.callSign}!`);
    });

    socket.on("match:incoming", ({ matchId, challenger }) => {
      const incoming: MatchSummary = {
        matchId,
        city: challenger.city || currentCity,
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
      showToast(`INCOMING CHALLENGE FROM ${challenger.callSign}!`);
    });

    socket.on("match:revealed", ({ matchId, opponent }) => {
      setMatches((prev) =>
        prev.map((m) =>
          m.matchId === matchId
            ? {
                ...m,
                status: "AGREED",
                revealedOpponent: opponent,
                updatedAt: "JUST NOW",
              }
            : m
        )
      );
      setActiveModalMatchId(matchId);
      showToast("MUTUAL FACE REVEAL UNLOCKED!");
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
      showToast("AUTO-DISPATCHING CLOSEST WATCHER…");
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
      showToast(`WATCHER ${watcherCallSign} IS HEADING YOUR WAY!`);
    });

    socket.on("match:watcher_unavailable", ({ message }) => {
      showToast(message.toUpperCase());
    });

    // Live moving Watcher GPS stream (sent ONLY to assigned fighters)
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
        curr && curr.matchId === matchId
          ? { ...curr, status: "LOCKED", locationPin }
          : curr
      );
      void refreshCityData(token, currentCity);
      showToast(`LOCATION LOCKED: ${locationPin.label ?? "PIN SET"}`);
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
      void refreshCityData(token, currentCity);
      showToast("MATCH IS NOW LIVE!");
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
        showToast(`WATCHER ${watcherCallSign ?? ""} WENT LIVE ON SPAR!`);
      } else {
        setLiveStreamBanner((curr) => (curr?.matchId === matchId ? null : curr));
        showToast("LIVE STREAM ENDED");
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
      setLiveStreamBanner((curr) => (curr?.matchId === matchId ? null : curr));
      void refreshMe(token);
      void refreshCityData(token, currentCity);
      showToast(`MATCH COMPLETED: ${outcome.replace(/_/g, " ")}`);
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
      showToast("MATCH CANCELLED");
    });

    socket.on("match:error", ({ error }) => {
      pendingChallengeRef.current = null;
      showToast(error.toUpperCase());
    });

    // Dedicated Watcher proximity dispatch handlers
    socket.on("watcher:status", ({ online }) => {
      setWatcherOnline(online);
    });

    socket.on("watcher:dispatch_offer", (offer) => {
      setDispatchOffer(offer);
      showToast(`DISPATCH OFFER: ${offer.distanceKm.toFixed(2)} KM AWAY!`);
    });

    socket.on("watcher:dispatch_expired", ({ matchId }) => {
      setDispatchOffer((curr) => (curr?.matchId === matchId ? null : curr));
      showToast("DISPATCH OFFER EXPIRED — ROLLED TO NEXT WATCHER");
    });

    socket.on("watcher:dispatch_declined", ({ matchId }) => {
      setDispatchOffer((curr) => (curr?.matchId === matchId ? null : curr));
      showToast("OFFER DECLINED — SENT TO NEXT CLOSEST WATCHER");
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
      showToast("DOSSIER UNLOCKED — LOCK NEUTRAL LOCATION PIN");
    });

    socket.on("watcher:error", ({ error }) => {
      showToast(error.toUpperCase());
    });

    socket.connect();

    // Keep presence fresh every 15s (fighters ping radar; online watchers ping GPS)
    const pingInterval = window.setInterval(() => {
      if (!socket.connected) return;
      if (isWatcher) {
        if (watcherOnline) socket.emit("watcher:ping", userCoordsRef.current);
      } else {
        socket.emit("radar:ping", userCoordsRef.current);
      }
    }, 15000);

    return () => {
      window.clearInterval(pingInterval);
      disconnectSparSocket();
      setSocketConnected(false);
    };
  }, [
    mode,
    token,
    currentUser?.userId,
    currentUser?.city,
    currentUser?.accountTag,
    isOnline,
    watcherOnline,
    refreshCityData,
    refreshMe,
    showToast,
  ]);

  const displayedCityStatus = useMemo(() => {
    if (mode === "demo") {
      return {
        ...cityStatus,
        fightersOnline: isOnline ? cityStatus.fightersOnline : cityStatus.fightersOnline - 1,
      };
    }
    return cityStatus;
  }, [mode, cityStatus, isOnline]);

  // Fighter-side active match that has an assigned Watcher (for Rapido-style tracker)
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
      if (!isWatcherAccount) setActiveTab("radar");
    } else {
      showToast("FIGHTER IS CURRENTLY OFF RADAR");
    }
  };

  const handleChallenge = (fighter: PublicFighterCard) => {
    if (challengedIds.has(fighter.userId)) return;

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
      if (next) {
        sock.emit("watcher:ping", userCoordsRef.current);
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
    if (isWatcherAccount) {
      sock.emit("watcher:ping", userCoordsRef.current);
      showToast("WATCHER GPS PING SENT!");
    } else {
      sock.emit("radar:ping", userCoordsRef.current);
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
    return (
      <AuthScreen
        onAuthenticated={handleAuthenticated}
        onEnterDemo={handleEnterDemo}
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
        activeTab={isWatcherAccount && activeTab === "radar" ? "watchers" : activeTab}
        onSelectTab={setActiveTab}
        currentUser={currentUser}
        city={currentUser.city}
        activeMatchCount={matches.length}
        isOnline={isOnline}
        mode={mode}
        socketConnected={socketConnected}
        onLogout={handleLogout}
        onPromoteToWatcher={handlePromoteToWatcher}
        promoting={promoting}
        onToggleOnline={() => {
          setIsOnline((v) => {
            const next = !v;
            showToast(next ? "BACK ONLINE [1V1]" : "RADAR PAUSED (HIDDEN)");
            return next;
          });
        }}
      />

      <main className="relative flex-1 min-h-0 w-full overflow-hidden">
        {/* DEDICATED WATCHER INTERFACE when accountTag === "WATCHER" */}
        {isWatcherAccount &&
          (activeTab === "watchers" || activeTab === "radar" || activeTab === "matches") && (
            <WatcherDashboard
              currentUser={currentUser}
              cityStatus={displayedCityStatus}
              watcherOnline={watcherOnline}
              socketConnected={socketConnected}
              geoStatus={geoStatus}
              userCoords={userCoords}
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

        {/* STANDARD FIGHTER RADAR when accountTag === "FIGHTER" */}
        {!isWatcherAccount && activeTab === "radar" && (
          <div className="relative w-full h-full">
            <RadarMap
              fighters={fighters}
              center={userCoords}
              selectedFighterId={selectedFighter?.userId ?? null}
              onSelectFighter={(fighter) => setSelectedFighter(fighter)}
              onlineCount={displayedCityStatus.fightersOnline}
              isLiveMode={mode === "live"}
              socketConnected={socketConnected}
              assignedWatcher={assignedWatcherMarker}
              meetupPin={trackedWatcherMatch?.locationPin ?? null}
            />

            {/* Rapido-style Assigned Watcher Live Tracker Banner */}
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

        {!isWatcherAccount && activeTab === "matches" && (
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

        {!isWatcherAccount && activeTab === "watchers" && (
          <WatchersView
            currentUser={currentUser}
            cityStatus={displayedCityStatus}
            watcherOnline={watcherOnline}
            onToggleWatcher={handleToggleWatcher}
            watcherQueue={watcherQueue}
            claimedMatch={claimedMatch}
            userCoords={userCoords}
            onClaimMatch={(matchId) =>
              getSparSocket()?.emit("watcher:accept", { matchId })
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
            onSubmitResult={(matchId, outcome: MatchOutcome) =>
              getSparSocket()?.emit("watcher:submit_result", { matchId, outcome })
            }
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
            onPromoteToWatcher={handlePromoteToWatcher}
            promoting={promoting}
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

        {/* City-Wide Live Stream Alert Pill */}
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
