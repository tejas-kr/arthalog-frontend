// Fetch client for /api/v1. Handles bearer injection, single-flight refresh
// on 401 (backend rotates refresh tokens), and FastAPI error shapes.
import { Platform } from 'react-native';
import { loadRefreshToken, saveRefreshToken } from '../lib/tokenStorage';
import { tokenHolder } from '../lib/tokenHolder';
import type { TokenOut } from './types';

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

function defaultBaseUrl(): string {
  // Android emulator reaches the dev host as 10.0.2.2; iOS sim/web use localhost.
  return Platform.OS === 'android'
    ? 'http://10.0.2.2:8000/api/v1'
    : 'http://localhost:8000/api/v1';
}

export const API_BASE_URL: string =
  process.env.EXPO_PUBLIC_API_BASE_URL?.replace(/\/$/, '') ?? defaultBaseUrl();

type Tokens = Pick<TokenOut, 'access_token' | 'refresh_token' | 'user'>;

// Set by the auth store so a failed refresh can tear down the session.
let onSessionExpired: (() => void) | null = null;
export function setSessionExpiredHandler(fn: () => void): void {
  onSessionExpired = fn;
}

function errorMessage(status: number, body: unknown): string {
  if (body && typeof body === 'object' && 'detail' in body) {
    const detail = (body as { detail: unknown }).detail;
    if (typeof detail === 'string') return detail;
    if (Array.isArray(detail)) {
      // FastAPI 422: [{loc, msg, ...}, ...]
      const msgs = detail.map((d) =>
        d && typeof d === 'object' && 'msg' in d ? String((d as { msg: unknown }).msg) : 'Invalid value',
      );
      return msgs.join('; ');
    }
  }
  return `Request failed (${status})`;
}

async function rawRequest<T>(
  path: string,
  init: RequestInit,
  accessToken: string | null,
): Promise<{ status: number; body: T | null }> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(init.headers as Record<string, string> | undefined),
  };
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
  let res: Response;
  try {
    res = await fetch(`${API_BASE_URL}${path}`, { ...init, headers });
  } catch {
    throw new ApiError(0, `Cannot reach the server at ${API_BASE_URL}. Is the backend running?`);
  }
  const text = await res.text();
  const body = text ? (JSON.parse(text) as T) : null;
  return { status: res.status, body };
}

let refreshInFlight: Promise<Tokens | null> | null = null;

async function refreshSession(): Promise<Tokens | null> {
  refreshInFlight ??= (async () => {
    const stored = await loadRefreshToken();
    if (!stored) return null;
    try {
      const { status, body } = await rawRequest<Tokens>(
        '/auth/refresh',
        { method: 'POST', body: JSON.stringify({ refresh_token: stored }) },
        null,
      );
      if (status >= 200 && status < 300 && body) {
        tokenHolder.set(body.access_token);
        await saveRefreshToken(body.refresh_token);
        return body;
      }
    } catch {
      // fall through to session-expired handling
    }
    return null;
  })();
  try {
    return await refreshInFlight;
  } finally {
    refreshInFlight = null;
  }
}

/** Refresh the stored token now (used on app launch to restore the session). */
export async function restoreSession(): Promise<Tokens | null> {
  return refreshSession();
}

export async function api<T>(
  path: string,
  init: RequestInit = {},
  opts: { auth?: boolean } = {},
): Promise<T> {
  const useAuth = opts.auth ?? true;
  const { status, body } = await rawRequest<T>(path, init, useAuth ? tokenHolder.get() : null);
  if (status >= 200 && status < 300) return body as T;

  if (status === 401 && useAuth) {
    const refreshed = await refreshSession();
    if (refreshed) {
      const retry = await rawRequest<T>(path, init, refreshed.access_token);
      if (retry.status >= 200 && retry.status < 300) return retry.body as T;
      if (retry.status === 401) onSessionExpired?.();
      throw new ApiError(retry.status, errorMessage(retry.status, retry.body));
    }
    onSessionExpired?.();
  }
  throw new ApiError(status, errorMessage(status, body));
}

export const apiPost = <T>(path: string, data: unknown, auth = true) =>
  api<T>(path, { method: 'POST', body: JSON.stringify(data) }, { auth });
export const apiPatch = <T>(path: string, data: unknown, auth = true) =>
  api<T>(path, { method: 'PATCH', body: JSON.stringify(data) }, { auth });
