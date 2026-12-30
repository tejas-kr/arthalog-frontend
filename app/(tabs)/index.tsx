// W02 Dashboard: this-month total, vs-last-month delta, recent list.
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
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { transactionsApi } from '../../src/api/transactions';
import { TransactionRow } from '../../src/components/TransactionRow';
import { EmptyState } from '../../src/components/EmptyState';
import { monthStartISO, lastMonthRangeISO, todayISO } from '../../src/lib/date';
import { formatPaise } from '../../src/lib/money';
import { useAuthStore } from '../../src/store/auth';
import { colors, radius, space } from '../../src/theme';

const monthParams = { from: monthStartISO(), to: todayISO(), limit: 50 };

export default function DashboardScreen() {
  const user = useAuthStore((s) => s.user);
  const [search, setSearch] = useState('');

  const monthQuery = useQuery({
    queryKey: ['transactions', 'dashboard-month'],
    queryFn: () => transactionsApi.list(monthParams),
  });
  const lastMonth = useQuery({
    queryKey: ['transactions', 'dashboard-last-month'],
    queryFn: () => transactionsApi.list({ ...lastMonthRangeISO(), limit: 1 }),
  });
  const recentQuery = useQuery({
    queryKey: ['transactions', 'dashboard-recent'],
    queryFn: () => transactionsApi.list({ limit: 5 }),
  });
  const notDefinedQuery = useQuery({
    queryKey: ['transactions', 'dashboard-not-defined'],
    queryFn: () => transactionsApi.list({ category: 'NOT DEFINED', limit: 1 }),
  });

  const monthTotal = monthQuery.data?.total_expense_paise ?? 0;
  const monthCount = monthQuery.data?.total_count ?? 0;
  const lastTotal = lastMonth.data?.total_expense_paise ?? 0;
  const delta =
    lastTotal > 0 ? Math.round(((monthTotal - lastTotal) / lastTotal) * 100) : null;
  const firstName = user?.name?.split(' ')[0] || user?.email?.split('@')[0] || 'there';
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

  const goTransactions = (params: Record<string, string> = {}) => {
    router.push({ pathname: '/(tabs)/transactions' as never, params });
  };

  const loading = monthQuery.isPending || recentQuery.isPending;

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={styles.headerRow}>
        <Text style={styles.greeting}>
          {greeting}, {firstName}
        </Text>
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => router.push('/add-expense')}
        >
          <Text style={styles.addButtonText}>＋ Add</Text>
        </TouchableOpacity>
      </View>

      <TextInput
        style={styles.search}
        value={search}
        onChangeText={setSearch}
        placeholder="Search transactions…"
        placeholderTextColor={colors.muted}
        returnKeyType="search"
        onSubmitEditing={() => {
          if (search.trim()) goTransactions({ q: search.trim() });
        }}
      />

      <View style={styles.summaryCard}>
        <Text style={styles.summaryLabel}>This month</Text>
        {monthQuery.isPending ? (
          <ActivityIndicator color={colors.brand} />
        ) : (
          <Text style={styles.summaryTotal}>{formatPaise(monthTotal)}</Text>
        )}
        <Text style={styles.summaryMeta}>
          {monthCount} expense{monthCount === 1 ? '' : 's'}
          {delta !== null ? (
            <>
              {'  ·  '}
              <Text style={{ color: delta <= 0 ? colors.brand : colors.danger }}>
                {delta > 0 ? '▲' : '▼'} {Math.abs(delta)}% vs last month
              </Text>
            </>
          ) : null}
        </Text>
        {(notDefinedQuery.data?.total_count ?? 0) > 0 ? (
          <TouchableOpacity onPress={() => goTransactions({ category: 'NOT DEFINED' })}>
            <Text style={styles.notDefined}>
              Not categorised: {notDefinedQuery.data?.total_count} — tap to fix
            </Text>
          </TouchableOpacity>
        ) : null}
      </View>

      <View style={styles.rowBetween}>
        <Text style={styles.sectionTitle}>Recent</Text>
        <TouchableOpacity onPress={() => goTransactions()}>
          <Text style={styles.seeAll}>See all</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator color={colors.brand} style={styles.spinner} />
      ) : monthQuery.error || recentQuery.error ? (
        <EmptyState
          title="Could not load your expenses"
          message="Check that the backend is running, then pull to retry."
          actionLabel="Retry"
          onAction={() => {
            void monthQuery.refetch();
            void recentQuery.refetch();
          }}
        />
      ) : (recentQuery.data?.items.length ?? 0) === 0 ? (
        <EmptyState
          title="No expenses yet"
          message="Add your first expense, or upload a bank statement (coming soon)."
          actionLabel="Add expense"
          onAction={() => router.push('/add-expense')}
        />
      ) : (
        <View style={styles.listCard}>
          {recentQuery.data!.items.map((tx) => (
            <TransactionRow
              key={tx.id}
              tx={tx}
              onPress={() => router.push(`/transaction/${tx.id}`)}
            />
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: space.lg, gap: space.md, maxWidth: 720, width: '100%', alignSelf: 'center' },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  greeting: { fontSize: 22, fontWeight: '700', color: colors.ink },
  addButton: {
    backgroundColor: colors.brand,
    borderRadius: radius.chip,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
  },
  addButtonText: { color: '#fff', fontWeight: '600', fontSize: 15 },
  search: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.chip,
    paddingHorizontal: space.md,
    paddingVertical: space.md,
    fontSize: 16,
    color: colors.ink,
  },
  summaryCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: space.xl,
    gap: space.xs,
  },
  summaryLabel: { fontSize: 14, color: colors.muted, fontWeight: '600' },
  summaryTotal: { fontSize: 32, fontWeight: '800', color: colors.ink, fontVariant: ['tabular-nums'] },
  summaryMeta: { fontSize: 14, color: colors.muted },
  notDefined: { fontSize: 14, color: colors.accentAmber, fontWeight: '600', marginTop: space.sm },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sectionTitle: { fontSize: 17, fontWeight: '700', color: colors.ink },
  seeAll: { fontSize: 15, color: colors.brandInk, fontWeight: '600' },
  spinner: { marginVertical: space.xl },
  listCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
});
