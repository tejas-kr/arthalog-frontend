// Settings: profile (GET/PATCH /me), sign out, about/privacy rows.
import { useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useMutation } from '@tanstack/react-query';
import { authApi } from '../../src/api/auth';
import { ApiError } from '../../src/api/client';
import { ConfirmDialog } from '../../src/components/ConfirmDialog';
import { useAuthStore } from '../../src/store/auth';
import { signOutWithGoogle } from '../../src/lib/googleSignIn';
import { colors, radius, space } from '../../src/theme';

export default function SettingsScreen() {
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);
  const logout = useAuthStore((s) => s.logout);
  const [name, setName] = useState(user?.name ?? '');
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const saveMutation = useMutation({
    mutationFn: () => authApi.updateMe({ name: name.trim() ? name.trim() : null }),
    onSuccess: (updated) => {
      setUser(updated);
      setMessage('Profile saved.');
      setError(null);
    },
    onError: (e) =>
      setError(e instanceof ApiError ? e.message : 'Could not save. Try again.'),
  });

  const doLogout = async () => {
    setLoggingOut(true);
    await signOutWithGoogle();
    await logout();
    setLoggingOut(false);
    // AuthGate redirects to /(auth)/welcome once user is cleared.
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Profile</Text>
        <Text style={styles.label}>Email</Text>
        <Text style={styles.value}>{user?.email ?? '—'}</Text>
        <Text style={styles.label}>Name</Text>
        <TextInput
          style={styles.input}
          value={name}
          onChangeText={setName}
          placeholder="Your name"
          placeholderTextColor={colors.muted}
        />
        {error ? <Text style={styles.error}>{error}</Text> : null}
        {message ? <Text style={styles.message}>{message}</Text> : null}
        <TouchableOpacity
          style={styles.saveButton}
          disabled={saveMutation.isPending}
          onPress={() => saveMutation.mutate()}
        >
          <Text style={styles.saveButtonText}>
            {saveMutation.isPending ? 'Saving…' : 'Save profile'}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>About & privacy</Text>
        <Text style={styles.body}>Statements are visible only to you.</Text>
        <Text style={styles.body}>
          Uploaded statement files are deleted from temporary storage after extraction.
        </Text>
        <Text style={styles.body}>ArthaLog — personal expense tracker (beta).</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Danger zone</Text>
        <TouchableOpacity style={styles.disabledRow} disabled>
          <Text style={styles.disabledText}>Delete account (coming soon)</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.logoutButton}
          onPress={() => setConfirmLogout(true)}
          disabled={loggingOut}
        >
          {loggingOut ? (
            <ActivityIndicator color={colors.danger} />
          ) : (
            <Text style={styles.logoutText}>Sign out</Text>
          )}
        </TouchableOpacity>
      </View>

      <ConfirmDialog
        visible={confirmLogout}
        title="Sign out?"
        message="You will need a new email code to sign in again."
        confirmLabel="Sign out"
        destructive
        onCancel={() => setConfirmLogout(false)}
        onConfirm={() => {
          setConfirmLogout(false);
          void doLogout();
        }}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: space.lg, gap: space.lg, maxWidth: 720, width: '100%', alignSelf: 'center' },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: space.xl,
    gap: space.sm,
  },
  cardTitle: { fontSize: 17, fontWeight: '700', color: colors.ink, marginBottom: space.sm },
  label: { fontSize: 13, fontWeight: '600', color: colors.muted },
  value: { fontSize: 16, color: colors.ink },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.chip,
    paddingHorizontal: space.md,
    paddingVertical: space.md,
    fontSize: 16,
    color: colors.ink,
  },
  body: { fontSize: 15, color: colors.muted },
  error: { color: colors.danger, fontSize: 14 },
  message: { color: colors.brand, fontSize: 14 },
  saveButton: {
    backgroundColor: colors.brand,
    borderRadius: radius.card,
    paddingVertical: space.md,
    alignItems: 'center',
    marginTop: space.md,
  },
  saveButtonText: { color: '#fff', fontSize: 15, fontWeight: '600' },
  disabledRow: { paddingVertical: space.md },
  disabledText: { color: colors.muted, fontSize: 15 },
  logoutButton: {
    borderWidth: 1,
    borderColor: colors.danger,
    borderRadius: radius.card,
    paddingVertical: space.md,
    alignItems: 'center',
  },
  logoutText: { color: colors.danger, fontSize: 15, fontWeight: '600' },
});
