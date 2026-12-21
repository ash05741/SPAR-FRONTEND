import type { AuthUser, BackendUser, CityStatus, LeaderboardEntry } from "../types";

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
    };
    if (typeof body?.error === "string") {
      return new ApiError(body.error, res.status);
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

  async signup(payload: {
    email: string;
    password: string;
    callSign: string;
    realName: string;
    heightCm: number;
    weightKg: number;
    fightingStyle?: string;
    city: string;
  }): Promise<{ token: string; user: AuthUser }> {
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
};
