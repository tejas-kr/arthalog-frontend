// Auth state: user + hydration flag. Access token lives in tokenHolder
// (memory), refresh token in secure storage (see tokenStorage.ts).
import { create } from 'zustand';
import { restoreSession, setSessionExpiredHandler } from '../api/client';
import { authApi } from '../api/auth';
import type { TokenOut, UserOut } from '../api/types';
import { tokenHolder } from '../lib/tokenHolder';
import {
  clearRefreshToken,
  loadRefreshToken,
  saveRefreshToken,
} from '../lib/tokenStorage';

interface AuthState {
  user: UserOut | null;
  hydrated: boolean;
  applyTokens: (tokens: TokenOut) => Promise<void>;
  hydrate: () => Promise<void>;
  logout: () => Promise<void>;
  setUser: (user: UserOut) => void;
  expireSession: () => void;
}

export const useAuthStore = create<AuthState>()((set, get) => ({
  user: null,
  hydrated: false,

  applyTokens: async (tokens) => {
    tokenHolder.set(tokens.access_token);
    await saveRefreshToken(tokens.refresh_token);
    set({ user: tokens.user });
  },

  hydrate: async () => {
    if (get().hydrated) return;
    const stored = await loadRefreshToken();
    if (stored) {
      const tokens = await restoreSession();
      if (tokens) {
        set({ user: tokens.user, hydrated: true });
        return;
      }
      tokenHolder.set(null);
      await clearRefreshToken();
    }
    set({ user: null, hydrated: true });
  },

  logout: async () => {
    const stored = await loadRefreshToken();
    try {
      if (stored) await authApi.logout(stored);
    } catch {
      // Local logout proceeds even if the server is unreachable.
    }
    tokenHolder.set(null);
    await clearRefreshToken();
    set({ user: null });
  },

  setUser: (user) => set({ user }),
  expireSession: () => {
    tokenHolder.set(null);
    set({ user: null });
  },
}));

// A refresh that fails mid-session (revoked/expired) drops back to sign-in.
setSessionExpiredHandler(() => {
  void clearRefreshToken();
  useAuthStore.getState().expireSession();
});
