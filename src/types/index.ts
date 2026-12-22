/**
 * TypeScript contracts aligned with spar-backend (read-only reference).
 *
 * REST API (http://localhost:5000):
 *  - POST /api/auth/signup
 *  - POST /api/auth/login
 *  - GET  /api/auth/me
 *  - GET  /api/leaderboard/:city
 *  - GET  /api/leaderboard/:city/status
 *
 * Socket.IO events:
 *  - Client -> Server:
 *      radar:ping, match:challenge, match:accept, match:confirm, match:cancel,
 *      watcher:toggle, watcher:accept, watcher:set_location,
 *      watcher:start_match, watcher:submit_result
 *  - Server -> Client:
 *      radar:update, match:created, match:incoming, match:revealed,
 *      match:searching_watcher, match:watcher_assigned, match:locked,
 *      match:live, match:completed, match:cancelled, match:error,
 *      watcher:status, watcher:match_available, watcher:claimed, watcher:error
 */

export type WatcherTier = 0 | 1 | 2 | 3;

export type AccountTag = "USER" | "FIGHTER" | "WATCHER";
export type ActiveMode = "USER" | "FIGHTER" | "WATCHER";

export const MIN_WATCHER_RANK = 5;

export type WatcherApplicationStatus = "NONE" | "PENDING" | "APPROVED" | "REJECTED";

export interface WatcherApplication {
  status: WatcherApplicationStatus;
  experience: string;
  reason: string;
  agreedToRules: boolean;
  submittedAt?: string;
}

export interface WatcherSettings {
  role: "WATCHER";
  canStream: boolean;
  canDispatch: boolean;
  dispatchRadiusPolicy: string;
  offerTimeoutSeconds: number;
  requiredChecklistItems: number;
}

export interface Coordinates {
  lat: number;
  lng: number;
}

/**
 * Public fighter radar card — strictly excludes private fields
 * (email, password, realName, verifiedFaceUrl, exactCoords).
 */
export interface PublicFighterCard {
  userId: string;
  callSign: string;
  avatarUrl: string;
  heightCm: number;
  weightKg: number;
  fightingStyle: string;
  rank: number;
  xp: number;
  wins: number;
  losses: number;
  totalMatches: number;
  conductScore?: number;
  watcherTier: WatcherTier;
  accountTag?: AccountTag;
  activeMode?: ActiveMode;
  watcherApplication?: WatcherApplication;
  city: string;
  fuzzedCoords: Coordinates;
  distanceKm?: number;
}

export interface CityStatus {
  city: string;
  fightersOnline: number;
  liveSpars: number;
  watchersDispatched: number;
}

export interface LeaderboardEntry {
  _id: string;
  callSign: string;
  avatarUrl: string;
  heightCm?: number;
  weightKg?: number;
  rank: number;
  xp: number;
  wins: number;
  losses: number;
  totalMatches: number;
  watcherTier: WatcherTier;
  fightingStyle: string;
  accountTag?: AccountTag;
}

export interface LiveFightPublicFighter {
  userId: string;
  callSign: string;
  avatarUrl: string;
  heightCm: number;
  weightKg: number;
  fightingStyle: string;
  rank: number;
  wins: number;
  losses: number;
}

export interface LiveFightEntry {
  matchId: string;
  city: string;
  stream: {
    isLive: boolean;
    startedAt: string | null;
    watcherCallSign: string;
  };
  fighterA: LiveFightPublicFighter;
  fighterB: LiveFightPublicFighter;
}

export type MatchStatus =
  | "CHALLENGED"
  | "AGREED"
  | "SEARCHING_WATCHER"
  | "LOCKED"
  | "LIVE"
  | "COMPLETED"
  | "CANCELLED";

export type MatchOutcome =
  | "FIGHTER_A_WIN"
  | "FIGHTER_B_WIN"
  | "DRAW"
  | "NO_CONTEST";

export interface MatchLocationPin extends Coordinates {
  label?: string;
}

export interface MatchChecklist {
  fightersGenuine: boolean;
  identityVerified: boolean;
  noWeapons: boolean;
  soloConfirmed: boolean;
}

export interface StreamStatusPayload {
  matchId: string;
  isLive: boolean;
  startedAt?: string;
  watcherCallSign?: string;
}

export interface DossierFighter {
  userId: string;
  callSign: string;
  realName: string;
  verifiedFaceUrl: string;
  avatarUrl: string;
  heightCm: number;
  weightKg: number;
  fightingStyle: string;
  rank: number;
  wins: number;
  losses: number;
}

export interface MatchDossier {
  fighterA: DossierFighter;
  fighterB: DossierFighter;
}

export interface DispatchOffer {
  matchId: string;
  city: string;
  midpoint: Coordinates;
  distanceKm: number;
  timeoutSeconds: number;
  expiresAt: number;
  queuePosition: number;
}

export interface WatcherLocationUpdate {
  matchId: string;
  watcherCallSign: string;
  lat: number;
  lng: number;
  updatedAt: string;
}

/** Private identity payload unlocked ONLY after mutual accept (`match:revealed`). */
export interface RevealedOpponentIdentity {
  callSign: string;
  realName: string;
  verifiedFaceUrl: string;
  heightCm: number;
  weightKg: number;
}

export interface MatchSummary {
  matchId: string;
  city: string;
  status: MatchStatus;
  opponent: Pick<
    PublicFighterCard,
    "userId" | "callSign" | "avatarUrl" | "fightingStyle" | "rank" | "wins" | "losses"
  >;
  role: "FIGHTER_A" | "FIGHTER_B" | "WATCHER";
  watcherCallSign?: string;
  watcherCoords?: Coordinates | null;
  locationPin?: MatchLocationPin;
  checklist: MatchChecklist;
  stream?: {
    isLive: boolean;
    startedAt?: string;
    watcherCallSign?: string;
  };
  fighterAConfirmed: boolean;
  fighterBConfirmed: boolean;
  revealedOpponent?: RevealedOpponentIdentity;
  dossier?: MatchDossier | null;
  outcome?: MatchOutcome;
  xpDelta?: number;
  rankDelta?: number;
  updatedAt: string;
}

export interface WatcherAvailableMatch {
  matchId: string;
  city: string;
  receivedAt: string;
}

export type ConnectionMode = "live" | "demo";

/** Mongoose User document returned by `/api/auth/me` and `match:incoming`. */
export interface BackendUser {
  _id: string;
  id?: string;
  email?: string;
  callSign: string;
  avatarUrl: string;
  heightCm?: number;
  weightKg?: number;
  fightingStyle: string;
  city: string;
  rank: number;
  xp: number;
  wins: number;
  losses: number;
  totalMatches: number;
  conductScore?: number;
  watcherTier: WatcherTier;
  accountTag: AccountTag;
  activeMode?: ActiveMode;
  watcherApplication?: WatcherApplication;
}

/** Backend ActiveFighter shape broadcast on `radar:update`. */
export interface BackendRadarFighter {
  userId: string;
  callSign: string;
  avatarUrl: string;
  heightCm: number;
  weightKg: number;
  fightingStyle: string;
  rank: number;
  wins: number;
  losses: number;
  city: string;
  fuzzedCoords: Coordinates;
  distanceKm?: number;
  xp?: number;
  totalMatches?: number;
  watcherTier?: WatcherTier;
}

export type NavTab =
  | "radar"
  | "matches"
  | "leaderboard"
  | "watchers"
  | "history"
  | "profile";

/** Backend Socket.IO payload shapes ready for live wiring. */
export interface RadarUpdatePayload {
  city?: string;
  onlineCount: number;
  fighters: BackendRadarFighter[];
}

export interface AuthUser {
  id: string;
  callSign: string;
  city: string;
  rank: number;
  watcherTier: WatcherTier;
  accountTag: AccountTag;
  activeMode: ActiveMode;
}
