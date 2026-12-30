// W01 Welcome / auth: Google (native dev build / GIS on web) + Email OTP.
import { useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { ApiError } from '../../src/api/client';
import { authApi } from '../../src/api/auth';
import { useAuthStore } from '../../src/store/auth';
import {
  GOOGLE_SIGN_IN_CONFIGURED,
  GoogleSignInCancelled,
  signInWithGoogle,
} from '../../src/lib/googleSignIn';
import { colors, radius, space } from '../../src/theme';

type Step = 'email' | 'code';

export default function WelcomeScreen() {
  const applyTokens = useAuthStore((s) => s.applyTokens);
  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    timer.current = setInterval(() => {
      setCooldown((c) => {
        if (c <= 1 && timer.current) clearInterval(timer.current);
        return Math.max(0, c - 1);
      });
    }, 1000);
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
  }, [cooldown]);

  const fail = (e: unknown, fallback: string) =>
    setError(e instanceof ApiError ? e.message : fallback);

  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

  const sendCode = async () => {
    setError(null);
    setBusy(true);
    try {
      await authApi.requestOtp(email.trim().toLowerCase());
      setStep('code');
      setCooldown(60);
    } catch (e) {
      fail(e, 'Could not send the code. Try again.');
    } finally {
      setBusy(false);
    }
  };

  const signInWithGoogleFlow = async () => {
    setError(null);
    setGoogleBusy(true);
    try {
      const idToken = await signInWithGoogle();
      const tokens = await authApi.google(idToken);
      await applyTokens(tokens);
      // AuthGate redirects to /(tabs) once user is set.
    } catch (e) {
      if (e instanceof GoogleSignInCancelled) {
        setError('Google sign-in cancelled.');
      } else {
        fail(e, 'Google sign-in failed. Try again or use email.');
      }
    } finally {
      setGoogleBusy(false);
    }
  };

  const verify = async () => {
    setError(null);
    setBusy(true);
    try {
      const tokens = await authApi.verifyOtp(email.trim().toLowerCase(), code.trim());
      await applyTokens(tokens);
      // AuthGate redirects to /(tabs) once user is set.
    } catch (e) {
      fail(e, 'Invalid code. Check and try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.logo}>ArthaLog</Text>
        <Text style={styles.valueProp}>
          Log expenses. Upload a statement, we extract — you just confirm.
        </Text>

        <TouchableOpacity
          style={[
            styles.googleButton,
            (!GOOGLE_SIGN_IN_CONFIGURED || googleBusy) && styles.googleDisabled,
          ]}
          onPress={signInWithGoogleFlow}
          disabled={!GOOGLE_SIGN_IN_CONFIGURED || googleBusy || busy}
          accessibilityState={{ disabled: !GOOGLE_SIGN_IN_CONFIGURED || googleBusy }}
        >
          <Text style={styles.googleText}>
            {googleBusy
              ? 'Connecting to Google…'
              : GOOGLE_SIGN_IN_CONFIGURED
                ? 'Continue with Google'
                : 'Continue with Google (not configured)'}
          </Text>
        </TouchableOpacity>
        <Text style={styles.googleNote}>
          {!GOOGLE_SIGN_IN_CONFIGURED
            ? 'Set EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID in .env to enable — or use email below.'
            : Platform.OS === 'web'
              ? 'Sign in with your Google account.'
              : 'Opens the Google account picker. Requires a development build (not Expo Go).'}
        </Text>

        {step === 'email' ? (
          <>
            <Text style={styles.label}>Email</Text>
            <TextInput
              style={styles.input}
              value={email}
              onChangeText={setEmail}
              placeholder="you@example.com"
              placeholderTextColor={colors.muted}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
            />
            {error ? <Text style={styles.error}>{error}</Text> : null}
            <TouchableOpacity
              style={[styles.primary, (!emailValid || busy) && styles.primaryDisabled]}
              onPress={sendCode}
              disabled={!emailValid || busy}
            >
              <Text style={styles.primaryText}>{busy ? 'Sending…' : 'Send code'}</Text>
            </TouchableOpacity>
          </>
        ) : (
          <>
            <Text style={styles.label}>We sent a 6-digit code to {email.trim()}</Text>
            <TextInput
              style={styles.input}
              value={code}
              onChangeText={(v) => setCode(v.replace(/\D/g, '').slice(0, 6))}
              placeholder="123456"
              placeholderTextColor={colors.muted}
              keyboardType="number-pad"
              autoComplete="sms-otp"
              maxLength={6}
            />
            {error ? <Text style={styles.error}>{error}</Text> : null}
            <TouchableOpacity
              style={[styles.primary, (code.length !== 6 || busy) && styles.primaryDisabled]}
              onPress={verify}
              disabled={code.length !== 6 || busy}
            >
              <Text style={styles.primaryText}>{busy ? 'Verifying…' : 'Verify & sign in'}</Text>
            </TouchableOpacity>
            <View style={styles.row}>
              <TouchableOpacity
                onPress={() => {
                  setStep('email');
                  setError(null);
                }}
              >
                <Text style={styles.link}>Use a different email</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={sendCode} disabled={cooldown > 0 || busy}>
                <Text style={styles.link}>
                  {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend code'}
                </Text>
              </TouchableOpacity>
            </View>
          </>
        )}

        <Text style={styles.privacy}>Statements are visible only to you.</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.bg },
  content: { flexGrow: 1, justifyContent: 'center', padding: space.xl, gap: space.sm, maxWidth: 520, width: '100%', alignSelf: 'center' },
  logo: { fontSize: 32, fontWeight: '800', color: colors.brandInk },
  valueProp: { fontSize: 16, color: colors.muted, marginBottom: space.xl },
  googleButton: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    paddingVertical: space.md,
    alignItems: 'center',
  },
  googleDisabled: { opacity: 0.55 },
  googleText: { fontSize: 16, fontWeight: '600', color: colors.ink },
  googleNote: { fontSize: 12, color: colors.muted },
  label: { fontSize: 14, fontWeight: '600', color: colors.brandInk, marginTop: space.lg },
  input: {
    fontSize: 16,
    color: colors.ink,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.chip,
    paddingHorizontal: space.md,
    paddingVertical: space.md,
  },
  primary: {
    backgroundColor: colors.brand,
    borderRadius: radius.card,
    paddingVertical: space.md,
    alignItems: 'center',
    marginTop: space.md,
  },
  primaryDisabled: { opacity: 0.55 },
  primaryText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  error: { color: colors.danger, fontSize: 14 },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginTop: space.md },
  link: { color: colors.brandInk, fontSize: 14, fontWeight: '600' },
  privacy: { textAlign: 'center', color: colors.muted, fontSize: 13, marginTop: space.xl },
});
