import { io, type Socket } from "socket.io-client";
import type {
  BackendUser,
  CityStatus,
  Coordinates,
  DispatchOffer,
  MatchChecklist,
  MatchDossier,
  MatchLocationPin,
  MatchOutcome,
  MatchStatus,
  RadarUpdatePayload,
  RevealedOpponentIdentity,
  StreamStatusPayload,
  WatcherLocationUpdate,
} from "../types";
import { API_BASE_URL } from "./api";

/** Typed Socket.IO event map matching spar-backend handlers. */
export interface ServerToClientEvents {
  "radar:update": (payload: RadarUpdatePayload) => void;
  "city:status": (payload: CityStatus) => void;
  "match:created": (payload: { matchId: string; status: string }) => void;
  "match:incoming": (payload: { matchId: string; challenger: BackendUser }) => void;
  "match:revealed": (payload: {
    matchId: string;
    opponent: RevealedOpponentIdentity;
  }) => void;
  "match:searching_watcher": (payload: {
    matchId: string;
    midpoint?: Coordinates;
  }) => void;
  "match:watcher_assigned": (payload: {
    matchId: string;
    watcherCallSign: string;
    watcherCoords?: Coordinates | null;
  }) => void;
  "match:watcher_unavailable": (payload: {
    matchId: string;
    message: string;
  }) => void;
  "match:locked": (payload: {
    matchId: string;
    locationPin: MatchLocationPin;
  }) => void;
  "match:live": (payload: { matchId: string }) => void;
  "match:stream_status": (payload: StreamStatusPayload) => void;
  "match:completed": (payload: {
    matchId: string;
    outcome: MatchOutcome;
  }) => void;
  "match:cancelled": (payload: { matchId: string }) => void;
  "match:error": (payload: { error: string }) => void;
  "watcher:status": (payload: {
    online: boolean;
    tier: number;
    coords?: Coordinates;
  }) => void;
  "watcher:dispatch_offer": (payload: DispatchOffer) => void;
  "watcher:dispatch_expired": (payload: { matchId: string }) => void;
  "watcher:dispatch_declined": (payload: { matchId: string }) => void;
  "watcher:location_update": (payload: WatcherLocationUpdate) => void;
  "watcher:claimed": (payload: {
    matchId: string;
    city: string;
    status: MatchStatus;
    dossier: MatchDossier | null;
  }) => void;
  "watcher:error": (payload: { error: string }) => void;
}

export interface ClientToServerEvents {
  "radar:ping": (coords: Coordinates) => void;
  "radar:leave": () => void;
  "match:challenge": (payload: { opponentId: string }) => void;
  "match:accept": (payload: { matchId: string }) => void;
  "match:confirm": (payload: { matchId: string }) => void;
  "match:cancel": (payload: { matchId: string }) => void;
  "watcher:ping": (coords: Coordinates) => void;
  "watcher:toggle": (payload: { online: boolean }) => void;
  "watcher:leave": () => void;
  "watcher:accept": (payload: { matchId: string }) => void;
  "watcher:decline": (payload: { matchId: string }) => void;
  "watcher:set_location": (payload: {
    matchId: string;
    lat: number;
    lng: number;
    label?: string;
  }) => void;
  "watcher:start_match": (payload: {
    matchId: string;
    checklist: MatchChecklist;
  }) => void;
  "watcher:stream_start": (payload: { matchId: string }) => void;
  "watcher:stream_stop": (payload: { matchId: string }) => void;
  "watcher:submit_result": (payload: {
    matchId: string;
    outcome: MatchOutcome;
  }) => void;
}

export type SparSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

let socketInstance: SparSocket | null = null;

/**
 * Factory ready to wire live backend events in the next milestone.
 * Auto-connect is disabled by default until a valid JWT token is supplied.
 */
export function createSparSocket(token: string): SparSocket {
  if (socketInstance) {
    socketInstance.disconnect();
  }

  socketInstance = io(API_BASE_URL, {
    auth: { token },
    autoConnect: false,
    transports: ["websocket", "polling"],
  });

  return socketInstance;
}

export function getSparSocket(): SparSocket | null {
  return socketInstance;
}

export function disconnectSparSocket(): void {
  if (socketInstance) {
    socketInstance.disconnect();
    socketInstance = null;
  }
}
