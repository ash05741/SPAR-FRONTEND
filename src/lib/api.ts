/**
 * Typed REST client for spar-backend endpoints using Bearer JWT auth headers.
 */
import type {
  ActiveMode,
  AuthUser,
  BackendUser,
  CityStatus,
  LeaderboardEntry,
  LiveFightEntry,
  WatcherApplication,
  WatcherSettings,
} from "../types";

export const API_BASE_URL =
  import.meta.env.VITE_API_URL?.replace(/\/$/, "") || "http://localhost:5000";

function authHeaders(token?: string | null): HeadersInit {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

export class ApiError extends Error {
  status: number;
  fieldErrors?: Record<string, string[]>;

  constructor(message: string, status: number, fieldErrors?: Record<string, string[]>) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

async function parseError(res: Response, fallback: string): Promise<ApiError> {
  try {
    const body = (await res.json()) as {
      error?: string | Record<string, string[] | undefined>;
      message?: string;
    };
    if (typeof body?.error === "string") {
      return new ApiError(body.error, res.status);
    }
    if (typeof body?.message === "string") {
      return new ApiError(body.message, res.status);
    }
    if (body?.error && typeof body.error === "object") {
      const cleaned: Record<string, string[]> = {};
      const parts: string[] = [];
      for (const [key, value] of Object.entries(body.error)) {
        if (Array.isArray(value) && value.length > 0) {
          cleaned[key] = value;
          parts.push(`${key}: ${value[0]}`);
        }
      }
      return new ApiError(parts.join(" • ") || fallback, res.status, cleaned);
    }
  } catch {
    // Non-JSON error body
  }
  return new ApiError(fallback, res.status);
}

/**
 * REST client matching spar-backend routes:
 * - GET  /health
 * - POST /api/auth/signup
 * - POST /api/auth/login
 * - GET  /api/auth/me
 * - GET  /api/leaderboard/:city
 * - GET  /api/leaderboard/:city/status
 * - GET  /api/matches/live
 * - POST /api/matches/:matchId/stream-token
 */
export const sparApi = {
  async checkHealth(): Promise<boolean> {
    try {
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 3000);
      const res = await fetch(`${API_BASE_URL}/health`, {
        signal: controller.signal,
      });
      window.clearTimeout(timeout);
      return res.ok;
    } catch {
      return false;
    }
  },

  async login(
    email: string,
    password: string
  ): Promise<{ token: string; user: AuthUser }> {
    const res = await fetch(`${API_BASE_URL}/api/auth/login`, {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify({ email, password }),
    });
    if (!res.ok) throw await parseError(res, `Login failed (${res.status})`);
    return res.json();
  },

  async signup(
    payload:
      | {
        accountTag: "USER";
        email: string;
        password: string;
        callSign: string;
      }
      | {
        accountTag: "FIGHTER";
        email: string;
        password: string;
        callSign: string;
        realName: string;
        heightCm: number;
        weightKg: number;
        fightingStyle?: string;
        city: string;
      }
  ): Promise<{ token: string; user: AuthUser }> {
    const res = await fetch(`${API_BASE_URL}/api/auth/signup`, {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw await parseError(res, `Signup failed (${res.status})`);
    return res.json();
  },

  async getMe(token: string): Promise<{ user: BackendUser }> {
    const res = await fetch(`${API_BASE_URL}/api/auth/me`, {
      headers: authHeaders(token),
    });
    if (!res.ok) throw await parseError(res, `Fetch profile failed (${res.status})`);
    return res.json();
  },

  async getCityLeaderboard(
    city: string,
    token: string
  ): Promise<{ city: string; leaderboard: LeaderboardEntry[] }> {
    const res = await fetch(
      `${API_BASE_URL}/api/leaderboard/${encodeURIComponent(city)}`,
      { headers: authHeaders(token) }
    );
    if (!res.ok)
      throw await parseError(res, `Fetch leaderboard failed (${res.status})`);
    return res.json();
  },

  async getCityStatus(city: string, token: string): Promise<CityStatus> {
    const res = await fetch(
      `${API_BASE_URL}/api/leaderboard/${encodeURIComponent(city)}/status`,
      { headers: authHeaders(token) }
    );
    if (!res.ok)
      throw await parseError(res, `Fetch city status failed (${res.status})`);
    return res.json();
  },

  async promoteToWatcher(
    token: string
  ): Promise<{ message: string; user: BackendUser }> {
    const res = await fetch(`${API_BASE_URL}/api/users/promote-to-watcher`, {
      method: "POST",
      headers: authHeaders(token),
    });
    if (!res.ok)
      throw await parseError(res, `Promotion failed (${res.status})`);
    return res.json();
  },

  async setActiveMode(
    token: string,
    activeMode: ActiveMode
  ): Promise<{ message: string; user: BackendUser }> {
    const res = await fetch(`${API_BASE_URL}/api/users/mode`, {
      method: "PATCH",
      headers: authHeaders(token),
      body: JSON.stringify({ activeMode }),
    });
    if (!res.ok)
      throw await parseError(res, `Mode switch failed (${res.status})`);
    return res.json();
  },

  async updateProfile(
    token: string,
    payload: {
      heightCm?: number;
      weightKg?: number;
      fightingStyle?: string;
      city?: string;
    }
  ): Promise<{ message: string; user: BackendUser; weightClass: string | null }> {
    const res = await fetch(`${API_BASE_URL}/api/users/me`, {
      method: "PATCH",
      headers: authHeaders(token),
      body: JSON.stringify(payload),
    });
    if (!res.ok)
      throw await parseError(res, `Profile update failed (${res.status})`);
    return res.json();
  },

  async getWatcherApplication(token: string): Promise<{
    accountTag: "USER" | "FIGHTER" | "WATCHER";
    activeMode: ActiveMode;
    rank: number;
    minWatcherRank: number;
    watcherTier: 0 | 1 | 2 | 3;
    totalMatches: number;
    conductScore: number;
    watcherApplication: WatcherApplication;
  }> {
    const res = await fetch(`${API_BASE_URL}/api/users/watcher-application`, {
      headers: authHeaders(token),
    });
    if (!res.ok)
      throw await parseError(res, `Failed to load Watcher application (${res.status})`);
    return res.json();
  },

  async applyForWatcher(
    token: string,
    payload: {
      experience: string;
      reason: string;
      agreedToRules: boolean;
    }
  ): Promise<{
    message: string;
    watcherApplication: WatcherApplication;
    user: BackendUser;
  }> {
    const res = await fetch(`${API_BASE_URL}/api/users/apply-watcher`, {
      method: "POST",
      headers: authHeaders(token),
      body: JSON.stringify(payload),
    });
    if (!res.ok)
      throw await parseError(res, `Application submission failed (${res.status})`);
    return res.json();
  },

  async getWatcherSettings(token: string): Promise<WatcherSettings> {
    const res = await fetch(`${API_BASE_URL}/api/users/watcher-settings`, {
      headers: authHeaders(token),
    });
    if (!res.ok)
      throw await parseError(res, `Watcher settings denied (${res.status})`);
    return res.json();
  },

  async getLiveMatches(token: string): Promise<{ matches: LiveFightEntry[] }> {
    const res = await fetch(`${API_BASE_URL}/api/matches/live`, {
      headers: authHeaders(token),
    });
    if (!res.ok)
      throw await parseError(res, `Failed to load live fights (${res.status})`);
    return res.json();
  },

  async getStreamToken(
    token: string,
    matchId: string
  ): Promise<{
    token: string;
    wsUrl: string;
    roomName: string;
    canPublish: boolean;
  }> {
    const res = await fetch(
      `${API_BASE_URL}/api/matches/${encodeURIComponent(matchId)}/stream-token`,
      {
        method: "POST",
        headers: authHeaders(token),
      }
    );
    if (!res.ok)
      throw await parseError(res, `Failed to get stream token (${res.status})`);
    return res.json();
  },
};