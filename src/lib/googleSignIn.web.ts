// Web Google Sign-In via Google Identity Services (the public native package
// has no free web support — that is their paid tier — so web talks to GIS
// directly and yields the same ID token the backend expects).
// Docs: https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid
export class GoogleSignInCancelled extends Error {
  constructor() {
    super('Google sign-in cancelled');
    this.name = 'GoogleSignInCancelled';
  }
}

interface GisCredentialResponse {
  credential: string;
}
interface GisAccountsId {
  initialize: (config: {
    client_id: string;
    callback: (response: GisCredentialResponse) => void;
    itp_support?: boolean;
  }) => void;
  renderButton: (parent: HTMLElement, options: Record<string, unknown>) => void;
  prompt: () => void;
  disableAutoSelect: () => void;
  cancel: () => void;
}
declare global {
  interface Window {
    google?: { accounts: { id: GisAccountsId } };
  }
}

const clientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;

export const GOOGLE_SIGN_IN_CONFIGURED = Boolean(clientId);

const GIS_SRC = 'https://accounts.google.com/gsi/client';
let scriptPromise: Promise<void> | null = null;
let initialized = false;
let hiddenButton: HTMLButtonElement | null = null;
let pending: {
  resolve: (idToken: string) => void;
  reject: (error: Error) => void;
  timer: ReturnType<typeof setTimeout>;
} | null = null;

function loadScript(): Promise<void> {
  scriptPromise ??= new Promise<void>((resolve, reject) => {
    if (window.google?.accounts?.id) {
      resolve();
      return;
    }
    const script = document.createElement('script');
    script.src = GIS_SRC;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Failed to load Google Identity Services.'));
    document.head.appendChild(script);
  });
  return scriptPromise;
}

async function ensureReady(): Promise<GisAccountsId> {
  if (!clientId) {
    throw new Error(
      'Google sign-in is not configured: set EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID in .env (the Web OAuth client ID).',
    );
  }
  await loadScript();
  const accountsId = window.google?.accounts?.id;
  if (!accountsId) throw new Error('Google Identity Services failed to initialize.');

  if (!initialized) {
    accountsId.initialize({
      client_id: clientId,
      itp_support: true,
      callback: (response) => {
        if (pending) {
          clearTimeout(pending.timer);
          const { resolve } = pending;
          pending = null;
          resolve(response.credential);
        }
      },
    });
    initialized = true;
  }

  if (!hiddenButton) {
    // Render Google's button off-screen and click it programmatically, so
    // the app's own button drives the flow.
    const host = document.createElement('div');
    host.style.cssText =
      'position:fixed;top:-1000px;left:-1000px;width:1px;height:1px;overflow:hidden;';
    document.body.appendChild(host);
    accountsId.renderButton(host, { theme: 'outline', size: 'large', width: 280 });
    hiddenButton = host.querySelector('button');
  }
  return accountsId;
}

export async function signInWithGoogle(): Promise<string> {
  await ensureReady();
  if (!hiddenButton) {
    throw new Error('Google sign-in button could not be prepared. Reload the page and retry.');
  }
  // A previous attempt that never completed (chooser closed) is abandoned.
  if (pending) {
    clearTimeout(pending.timer);
    pending.reject(new GoogleSignInCancelled());
    pending = null;
  }
  const button = hiddenButton;
  return new Promise<string>((resolve, reject) => {
    pending = {
      resolve,
      reject,
      timer: setTimeout(() => {
        if (pending) {
          pending = null;
          reject(new Error('Google sign-in timed out. Please try again.'));
        }
      }, 3 * 60 * 1000),
    };
    button.click();
  });
}

export async function signOutWithGoogle(): Promise<void> {
  try {
    window.google?.accounts?.id?.disableAutoSelect();
  } catch {
    // Best-effort only.
  }
}
