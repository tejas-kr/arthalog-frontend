// Native Google Sign-In (Android/iOS development builds only — the native
// module is not part of Expo Go). Metro resolves googleSignIn.web.ts instead
// on web, so this file (and the native package) never enters the web bundle.
// Docs: https://react-native-google-signin.github.io/docs/setting-up/expo
import {
  GoogleSignin,
  isErrorWithCode,
  isSuccessResponse,
  statusCodes,
} from '@react-native-google-signin/google-signin';

export class GoogleSignInCancelled extends Error {
  constructor() {
    super('Google sign-in cancelled');
    this.name = 'GoogleSignInCancelled';
  }
}

const webClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
const iosClientId = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID;

export const GOOGLE_SIGN_IN_CONFIGURED = Boolean(webClientId);

export async function signInWithGoogle(): Promise<string> {
  if (!webClientId) {
    throw new Error(
      'Google sign-in is not configured: set EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID in .env (the Web OAuth client ID).',
    );
  }
  GoogleSignin.configure({
    webClientId,
    ...(iosClientId ? { iosClientId } : {}),
  });
  try {
    await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    const response = await GoogleSignin.signIn();
    if (!isSuccessResponse(response)) {
      // response.type === 'cancelled'
      throw new GoogleSignInCancelled();
    }
    const idToken = response.data.idToken;
    if (!idToken) {
      throw new Error('Google did not return an ID token. Check the Web client ID configuration.');
    }
    return idToken;
  } catch (error) {
    if (error instanceof GoogleSignInCancelled) throw error;
    if (isErrorWithCode(error)) {
      if (error.code === statusCodes.SIGN_IN_CANCELLED) throw new GoogleSignInCancelled();
      if (error.code === statusCodes.IN_PROGRESS) {
        throw new Error('A Google sign-in is already in progress.');
      }
      if (error.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
        throw new Error('Google Play Services is not available or needs updating.');
      }
    }
    throw error;
  }
}

export async function signOutWithGoogle(): Promise<void> {
  try {
    await GoogleSignin.signOut();
  } catch {
    // Best-effort: clearing the Google session must never block app logout.
  }
}
