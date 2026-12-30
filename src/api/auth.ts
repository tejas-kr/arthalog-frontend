// Auth endpoints — mirrors arthalog/src/arthalog/routers/auth.py.
import { api, apiPatch, apiPost } from './client';
import type { TokenOut, UserOut } from './types';

export const authApi = {
  requestOtp: (email: string) =>
    apiPost<{ detail: string }>('/auth/otp/request', { email }, false),
  verifyOtp: (email: string, code: string) =>
    apiPost<TokenOut>('/auth/otp/verify', { email, code }, false),
  // ID token from Google Sign-In (native dev build / GIS on web, see
  // src/lib/googleSignIn[.web].ts). Backend returns 501 until
  // GOOGLE_CLIENT_IDS is configured.
  google: (idToken: string) => apiPost<TokenOut>('/auth/google', { id_token: idToken }, false),
  refresh: (refreshToken: string) =>
    apiPost<TokenOut>('/auth/refresh', { refresh_token: refreshToken }, false),
  logout: (refreshToken: string) =>
    api<void>('/auth/logout', {
      method: 'POST',
      body: JSON.stringify({ refresh_token: refreshToken }),
    }),
  me: () => api<UserOut>('/me'),
  updateMe: (data: { name?: string | null; avatar_url?: string | null }) =>
    apiPatch<UserOut>('/me', data),
};
