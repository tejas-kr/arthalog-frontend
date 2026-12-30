// W05 Edit transaction (FR-6) + delete (FR-2). Shows source banner and the
// read-only original extracted data for bank-statement rows.
import { useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { transactionsApi } from '../../src/api/transactions';
import { TransactionForm } from '../../src/components/TransactionForm';
import { ConfirmDialog } from '../../src/components/ConfirmDialog';
import { EmptyState } from '../../src/components/EmptyState';
import { formatDate } from '../../src/lib/date';
import { formatPaise } from '../../src/lib/money';
import { colors, radius, space } from '../../src/theme';

export default function TransactionDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const queryClient = useQueryClient();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [showOriginal, setShowOriginal] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const query = useQuery({
    queryKey: ['transaction', id],
    queryFn: () => transactionsApi.get(String(id)),
    enabled: !!id,
  });

  const deleteMutation = useMutation({
    mutationFn: () => transactionsApi.remove(String(id)),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['transactions'] });
      router.back();
    },
    onError: (e) => {
      setConfirmDelete(false);
      setDeleteError(e instanceof Error ? e.message : 'Could not delete. Try again.');
    },
  });

  if (query.isPending) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color={colors.brand} size="large" />
      </View>
    );
  }

  if (query.isError || !query.data) {
    return (
      <View style={styles.screen}>
        <EmptyState
          title="Transaction not found"
          message="It may have been deleted already."
          actionLabel="Go back"
          onAction={() => router.back()}
        />
      </View>
    );
  }

  const tx = query.data;

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {tx.source === 'BANK_STATEMENT' ? (
          <View style={styles.banner}>
            <Text style={styles.bannerText}>
              Imported from a bank statement · {formatDate(tx.date)}. Editing won&apos;t change
              the original file.
            </Text>
          </View>
        ) : null}

        {deleteError ? <Text style={styles.error}>{deleteError}</Text> : null}

        <TransactionForm initial={tx} />

        {tx.original_data ? (
          <View style={styles.originalCard}>
            <TouchableOpacity onPress={() => setShowOriginal((s) => !s)}>
              <Text style={styles.originalTitle}>
                Original extracted data {showOriginal ? '▴' : '▾'}
              </Text>
            </TouchableOpacity>
            {showOriginal
              ? Object.entries(tx.original_data).map(([key, value]) => (
                  <View key={key} style={styles.originalRow}>
                    <Text style={styles.originalKey}>{key}</Text>
                    <Text style={styles.originalValue}>{String(value)}</Text>
                  </View>
                ))
              : null}
          </View>
        ) : null}

        <View style={styles.dangerZone}>
          <TouchableOpacity
            style={styles.deleteButton}
            onPress={() => setConfirmDelete(true)}
            disabled={deleteMutation.isPending}
          >
            <Text style={styles.deleteText}>
              {deleteMutation.isPending ? 'Deleting…' : 'Delete transaction'}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      <ConfirmDialog
        visible={confirmDelete}
        title="Delete transaction?"
        message={`Delete "${tx.description}" (${formatPaise(tx.amount_paise)})? This cannot be undone.`}
        confirmLabel="Delete"
        destructive
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() => deleteMutation.mutate()}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  scrollContent: { paddingBottom: space.xl },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg },
  banner: {
    margin: space.lg,
    marginBottom: 0,
    backgroundColor: colors.bankVioletBg,
    borderRadius: radius.chip,
    padding: space.md,
  },
  bannerText: { fontSize: 14, color: colors.bankViolet },
  error: { color: colors.danger, fontSize: 14, margin: space.lg, marginBottom: 0 },
  originalCard: {
    margin: space.lg,
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: space.lg,
    gap: space.sm,
  },
  originalTitle: { fontSize: 15, fontWeight: '700', color: colors.ink },
  originalRow: { flexDirection: 'row', justifyContent: 'space-between', gap: space.md },
  originalKey: { fontSize: 13, color: colors.muted, fontWeight: '600' },
  originalValue: { fontSize: 13, color: colors.ink, flexShrink: 1, textAlign: 'right' },
  dangerZone: { paddingHorizontal: space.lg },
  deleteButton: {
    borderWidth: 1,
    borderColor: colors.danger,
    borderRadius: radius.card,
    paddingVertical: space.md,
    alignItems: 'center',
    backgroundColor: colors.surface,
  },
  deleteText: { color: colors.danger, fontSize: 15, fontWeight: '600' },
});
