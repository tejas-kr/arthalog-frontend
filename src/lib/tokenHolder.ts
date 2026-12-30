// In-memory access-token holder. Kept outside zustand so the API client can
// read/refresh the token without a circular import with the auth store.
let accessToken: string | null = null;

export const tokenHolder = {
  get: (): string | null => accessToken,
  set: (token: string | null): void => {
    accessToken = token;
  },
};
