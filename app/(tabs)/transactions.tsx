// W03 Transactions (FR-5) + W09 bulk edit (FR-7) + W10 filter sheet.
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { transactionsApi } from '../../src/api/transactions';
import type { ListParams, Recurrence, TransactionOut, TxSource } from '../../src/api/types';
import { TransactionRow } from '../../src/components/TransactionRow';
import { EmptyState } from '../../src/components/EmptyState';
import { ConfirmDialog } from '../../src/components/ConfirmDialog';
import { dayLabel } from '../../src/lib/date';
import { formatPaise } from '../../src/lib/money';
import { categoryPresets, colors, radius, space } from '../../src/theme';

interface Filters {
  q: string;
  from: string;
  to: string;
  category: string;
  source: TxSource | '';
  recurrence: Recurrence | '';
}

const emptyFilters: Filters = {
  q: '',
  from: '',
  to: '',
  category: '',
  source: '',
  recurrence: '',
};

const PAGE_SIZE = 50;

function toParams(f: Filters, offset: number): ListParams {
  return {
    ...(f.q.trim() ? { q: f.q.trim() } : {}),
    ...(f.from ? { from: f.from } : {}),
    ...(f.to ? { to: f.to } : {}),
    ...(f.category ? { category: f.category } : {}),
    ...(f.source ? { source: f.source } : {}),
    ...(f.recurrence ? { recurrence: f.recurrence } : {}),
    limit: PAGE_SIZE,
    offset,
  };
}

export default function TransactionsScreen() {
  const queryClient = useQueryClient();
  const navParams = useLocalSearchParams<{ q?: string; category?: string }>();
  const lastNavRef = useRef<string>('');

  const [filters, setFilters] = useState<Filters>(emptyFilters);
  const [draft, setDraft] = useState<Filters>(emptyFilters);
  const [filterOpen, setFilterOpen] = useState(false);
  const [selectMode, setSelectMode] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [bulkSheet, setBulkSheet] = useState<'category' | 'recurrence' | null>(null);
  const [bulkCategory, setBulkCategory] = useState('NOT DEFINED');
  const [bulkRecurrence, setBulkRecurrence] = useState<Recurrence>('ONE_TIME');
  const [bulkError, setBulkError] = useState<string | null>(null);
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);

  // Apply one-shot params pushed from Dashboard (search / not-categorised).
  useEffect(() => {
    const key = `${navParams.q ?? ''}|${navParams.category ?? ''}`;
    if (!key.trim() || key === lastNavRef.current) return;
    lastNavRef.current = key;
    setFilters((f) => ({
      ...f,
      ...(navParams.q ? { q: String(navParams.q) } : {}),
      ...(navParams.category ? { category: String(navParams.category) } : {}),
    }));
  }, [navParams.q, navParams.category]);

  const listQuery = useInfiniteQuery({
    queryKey: ['transactions', 'list', filters],
    initialPageParam: 0,
    queryFn: ({ pageParam }) => transactionsApi.list(toParams(filters, pageParam)),
    getNextPageParam: (lastPage, pages) => {
      const loaded = pages.reduce((acc, p) => acc + p.items.length, 0);
      return loaded < lastPage.total_count ? loaded : undefined;
    },
  });

  const items = useMemo(
    () => listQuery.data?.pages.flatMap((p) => p.items) ?? [],
    [listQuery.data],
  );
  const firstPage = listQuery.data?.pages[0];

  const groups = useMemo(() => {
    const byDay = new Map<string, { txs: TransactionOut[]; subtotal: number }>();
    for (const tx of items) {
      const group = byDay.get(tx.date) ?? { txs: [], subtotal: 0 };
      group.txs.push(tx);
      if (tx.direction === 'DEBIT') group.subtotal += tx.amount_paise;
      byDay.set(tx.date, group);
    }
    return [...byDay.entries()].map(([date, g]) => ({ date, ...g }));
  }, [items]);

  const selectedTxs = useMemo(
    () => items.filter((tx) => selected.includes(tx.id)),
    [items, selected],
  );
  const selectedTotal = selectedTxs.reduce(
    (sum, tx) => sum + (tx.direction === 'DEBIT' ? tx.amount_paise : 0),
    0,
  );

  const invalidate = () =>
    void queryClient.invalidateQueries({ queryKey: ['transactions'] });

  const bulkMutation = useMutation({
    mutationFn: () =>
      bulkSheet === 'category'
        ? transactionsApi.bulkEdit({ ids: selected, category: bulkCategory, confirmed: true })
        : transactionsApi.bulkEdit({ ids: selected, recurrence: bulkRecurrence, confirmed: true }),
    onSuccess: () => {
      invalidate();
      setBulkSheet(null);
      exitSelect();
    },
    onError: (e) => setBulkError(e instanceof Error ? e.message : 'Bulk edit failed.'),
  });

  const bulkDeleteMutation = useMutation({
    mutationFn: () => Promise.all(selected.map((id) => transactionsApi.remove(id))),
    onSuccess: () => {
      invalidate();
      setConfirmBulkDelete(false);
      exitSelect();
    },
    onError: () => setConfirmBulkDelete(false),
  });

  function exitSelect() {
    setSelectMode(false);
    setSelected([]);
  }

  function toggleSelect(id: string) {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }

  function onRowPress(tx: TransactionOut) {
    if (selectMode) toggleSelect(tx.id);
    else router.push(`/transaction/${tx.id}`);
  }

  function onRowLongPress(tx: TransactionOut) {
    setSelectMode(true);
    setSelected((prev) => (prev.includes(tx.id) ? prev : [...prev, tx.id]));
  }

  const activeFilterCount =
    (filters.from ? 1 : 0) +
    (filters.to ? 1 : 0) +
    (filters.category ? 1 : 0) +
    (filters.source ? 1 : 0) +
    (filters.recurrence ? 1 : 0) +
    (filters.q.trim() ? 1 : 0);

  const openFilters = () => {
    setDraft(filters);
    setFilterOpen(true);
  };

  const applyFilters = () => {
    setFilters(draft);
    setFilterOpen(false);
  };

  const clearFilters = () => {
    setFilters(emptyFilters);
    setDraft(emptyFilters);
  };

  return (
    <View style={styles.screen}>
      <View style={styles.controls}>
        <TextInput
          style={styles.search}
          value={filters.q}
          onChangeText={(q) => setFilters((f) => ({ ...f, q }))}
          placeholder="Search description…"
          placeholderTextColor={colors.muted}
          returnKeyType="search"
        />
        <View style={styles.controlRow}>
          <TouchableOpacity style={styles.controlButton} onPress={openFilters}>
            <Text style={styles.controlButtonText}>
              Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.controlButton}
            onPress={() => (selectMode ? exitSelect() : setSelectMode(true))}
          >
            <Text style={styles.controlButtonText}>
              {selectMode ? 'Done selecting' : 'Select'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.controlButton, styles.addButton]}
            onPress={() => router.push('/add-expense')}
          >
            <Text style={styles.addButtonText}>＋ Add</Text>
          </TouchableOpacity>
        </View>
        {activeFilterCount > 0 ? (
          <View style={styles.activeChips}>
            {filters.category ? (
              <Text style={styles.activeChip}>Category: {filters.category}</Text>
            ) : null}
            {filters.source ? (
              <Text style={styles.activeChip}>
                {filters.source === 'BANK_STATEMENT' ? 'Bank' : 'Manual'}
              </Text>
            ) : null}
            {filters.recurrence ? (
              <Text style={styles.activeChip}>
                {filters.recurrence === 'RECURRING' ? 'Recurring' : 'One time'}
              </Text>
            ) : null}
            {filters.from || filters.to ? (
              <Text style={styles.activeChip}>
                {filters.from || '…'} → {filters.to || '…'}
              </Text>
            ) : null}
            <TouchableOpacity onPress={clearFilters}>
              <Text style={styles.clearLink}>Clear all</Text>
            </TouchableOpacity>
          </View>
        ) : null}
        <Text style={styles.totalsBar}>
          Showing {firstPage?.total_count ?? 0} · Total{' '}
          {formatPaise(firstPage?.total_expense_paise ?? 0)}
        </Text>
      </View>

      {listQuery.isPending ? (
        <ActivityIndicator color={colors.brand} style={styles.spinner} />
      ) : listQuery.isError ? (
        <EmptyState
          title="Could not load transactions"
          message="Check that the backend is running, then retry."
          actionLabel="Retry"
          onAction={() => void listQuery.refetch()}
        />
      ) : items.length === 0 ? (
        <EmptyState
          title="Nothing matches"
          message="Try clearing filters, or add an expense."
          actionLabel={activeFilterCount > 0 ? 'Clear filters' : 'Add expense'}
          onAction={activeFilterCount > 0 ? clearFilters : () => router.push('/add-expense')}
        />
      ) : (
        <FlatList
          style={styles.list}
          contentContainerStyle={styles.listContent}
          data={groups}
          keyExtractor={(g) => g.date}
          renderItem={({ item: group }) => (
            <View>
              <View style={styles.dayHeader}>
                <Text style={styles.dayLabel}>{dayLabel(group.date)}</Text>
                <Text style={styles.daySubtotal}>−{formatPaise(group.subtotal)}</Text>
              </View>
              <View style={styles.groupCard}>
                {group.txs.map((tx) => (
                  <TransactionRow
                    key={tx.id}
                    tx={tx}
                    onPress={() => onRowPress(tx)}
                    onLongPress={() => onRowLongPress(tx)}
                    selectable={selectMode}
                    selected={selected.includes(tx.id)}
                  />
                ))}
              </View>
            </View>
          )}
          ListFooterComponent={
            listQuery.hasNextPage ? (
              <TouchableOpacity
                style={styles.loadMore}
                onPress={() => void listQuery.fetchNextPage()}
                disabled={listQuery.isFetchingNextPage}
              >
                <Text style={styles.loadMoreText}>
                  {listQuery.isFetchingNextPage ? 'Loading…' : 'Load more'}
                </Text>
              </TouchableOpacity>
            ) : undefined
          }
        />
      )}

      {selectMode ? (
        <View style={styles.bulkBar}>
          <Text style={styles.bulkBarText}>
            {selected.length} selected · {formatPaise(selectedTotal)}
          </Text>
          <View style={styles.bulkActions}>
            <TouchableOpacity
              style={styles.bulkButton}
              disabled={selected.length === 0}
              onPress={() => {
                setBulkError(null);
                setBulkSheet('category');
              }}
            >
              <Text style={styles.bulkButtonText}>Category</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.bulkButton}
              disabled={selected.length === 0}
              onPress={() => {
                setBulkError(null);
                setBulkSheet('recurrence');
              }}
            >
              <Text style={styles.bulkButtonText}>Recurrence</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.bulkButton, styles.bulkButtonDanger]}
              disabled={selected.length === 0}
              onPress={() => setConfirmBulkDelete(true)}
            >
              <Text style={[styles.bulkButtonText, styles.bulkButtonTextDanger]}>Delete</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : null}

      {/* W10 Filter sheet */}
      <Modal visible={filterOpen} transparent animationType="slide" onRequestClose={() => setFilterOpen(false)}>
        <View style={styles.sheetBackdrop}>
          <View style={styles.sheet}>
            <Text style={styles.sheetTitle}>Filters</Text>
            <ScrollView>
              <Text style={styles.label}>Date from (YYYY-MM-DD)</Text>
              <TextInput
                style={styles.sheetInput}
                value={draft.from}
                onChangeText={(from) => setDraft((d) => ({ ...d, from }))}
                placeholder="2026-12-01"
                placeholderTextColor={colors.muted}
                autoCapitalize="none"
              />
              <Text style={styles.label}>Date to</Text>
              <TextInput
                style={styles.sheetInput}
                value={draft.to}
                onChangeText={(to) => setDraft((d) => ({ ...d, to }))}
                placeholder="2026-12-31"
                placeholderTextColor={colors.muted}
                autoCapitalize="none"
              />
              <Text style={styles.label}>Category</Text>
              <View style={styles.chips}>
                <TouchableOpacity
                  style={[styles.chip, draft.category === '' && styles.chipOn]}
                  onPress={() => setDraft((d) => ({ ...d, category: '' }))}
                >
                  <Text style={styles.chipText}>Any</Text>
                </TouchableOpacity>
                {categoryPresets.map((c) => (
                  <TouchableOpacity
                    key={c}
                    style={[styles.chip, draft.category === c && styles.chipOn]}
                    onPress={() => setDraft((d) => ({ ...d, category: c }))}
                  >
                    <Text style={styles.chipText}>{c}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <Text style={styles.label}>Source</Text>
              <View style={styles.chips}>
                {(
                  [
                    { label: 'Any', value: '' },
                    { label: 'Manual', value: 'MANUAL' },
                    { label: 'Bank', value: 'BANK_STATEMENT' },
                  ] as { label: string; value: TxSource | '' }[]
                ).map((opt) => (
                  <TouchableOpacity
                    key={opt.label}
                    style={[styles.chip, draft.source === opt.value && styles.chipOn]}
                    onPress={() => setDraft((d) => ({ ...d, source: opt.value }))}
                  >
                    <Text style={styles.chipText}>{opt.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <Text style={styles.label}>Recurrence</Text>
              <View style={styles.chips}>
                {(
                  [
                    { label: 'Any', value: '' },
                    { label: 'One time', value: 'ONE_TIME' },
                    { label: 'Recurring', value: 'RECURRING' },
                  ] as { label: string; value: Recurrence | '' }[]
                ).map((opt) => (
                  <TouchableOpacity
                    key={opt.label}
                    style={[styles.chip, draft.recurrence === opt.value && styles.chipOn]}
                    onPress={() => setDraft((d) => ({ ...d, recurrence: opt.value }))}
                  >
                    <Text style={styles.chipText}>{opt.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>
            <View style={styles.sheetActions}>
              <TouchableOpacity onPress={() => setDraft(emptyFilters)}>
                <Text style={styles.clearLink}>Clear all</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.sheetApply} onPress={applyFilters}>
                <Text style={styles.sheetApplyText}>Show results</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* W09 Bulk-edit sheet */}
      <Modal visible={bulkSheet !== null} transparent animationType="slide" onRequestClose={() => setBulkSheet(null)}>
        <View style={styles.sheetBackdrop}>
          <View style={styles.sheet}>
            <Text style={styles.sheetTitle}>
              {bulkSheet === 'category' ? 'Set category' : 'Set recurrence'} for {selected.length}{' '}
              transactions
            </Text>
            {bulkSheet === 'category' ? (
              <View style={styles.chips}>
                {categoryPresets.map((c) => (
                  <TouchableOpacity
                    key={c}
                    style={[styles.chip, bulkCategory === c && styles.chipOn]}
                    onPress={() => setBulkCategory(c)}
                  >
                    <Text style={styles.chipText}>{c}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            ) : (
              <View style={styles.chips}>
                {(
                  [
                    { label: 'One time', value: 'ONE_TIME' },
                    { label: 'Recurring', value: 'RECURRING' },
                  ] as { label: string; value: Recurrence }[]
                ).map((opt) => (
                  <TouchableOpacity
                    key={opt.value}
                    style={[styles.chip, bulkRecurrence === opt.value && styles.chipOn]}
                    onPress={() => setBulkRecurrence(opt.value)}
                  >
                    <Text style={styles.chipText}>{opt.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
            {bulkError ? <Text style={styles.bulkError}>{bulkError}</Text> : null}
            <Text style={styles.confirmHint}>Apply to {selected.length} transactions?</Text>
            <View style={styles.sheetActions}>
              <TouchableOpacity onPress={() => setBulkSheet(null)}>
                <Text style={styles.clearLink}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.sheetApply}
                disabled={bulkMutation.isPending}
                onPress={() => bulkMutation.mutate()}
              >
                <Text style={styles.sheetApplyText}>
                  {bulkMutation.isPending ? 'Applying…' : 'Apply'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <ConfirmDialog
        visible={confirmBulkDelete}
        title="Delete transactions?"
        message={`Delete ${selected.length} selected transaction${selected.length === 1 ? '' : 's'} totalling ${formatPaise(selectedTotal)}? This cannot be undone.`}
        confirmLabel="Delete"
        destructive
        onCancel={() => setConfirmBulkDelete(false)}
        onConfirm={() => bulkDeleteMutation.mutate()}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  controls: { padding: space.lg, gap: space.sm, maxWidth: 720, width: '100%', alignSelf: 'center' },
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
  controlRow: { flexDirection: 'row', gap: space.sm },
  controlButton: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    borderRadius: radius.chip,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
  },
  controlButtonText: { fontSize: 14, color: colors.brandInk, fontWeight: '600' },
  addButton: { backgroundColor: colors.brand, borderColor: colors.brand },
  addButtonText: { color: '#fff', fontSize: 14, fontWeight: '600' },
  activeChips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, alignItems: 'center' },
  activeChip: {
    backgroundColor: colors.accentAmberBg,
    color: colors.accentAmber,
    borderRadius: radius.chip,
    paddingHorizontal: space.sm,
    paddingVertical: 3,
    fontSize: 12,
    fontWeight: '600',
    overflow: 'hidden',
  },
  clearLink: { color: colors.brandInk, fontSize: 14, fontWeight: '600' },
  totalsBar: { fontSize: 14, color: colors.muted, fontWeight: '600' },
  spinner: { marginVertical: space.xl },
  list: { flex: 1 },
  listContent: { padding: space.lg, paddingTop: 0, gap: space.lg, maxWidth: 720, width: '100%', alignSelf: 'center' },
  dayHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: space.sm },
  dayLabel: { fontSize: 14, fontWeight: '700', color: colors.brandInk },
  daySubtotal: { fontSize: 14, color: colors.muted, fontVariant: ['tabular-nums'] },
  groupCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  loadMore: {
    alignItems: 'center',
    paddingVertical: space.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.chip,
    backgroundColor: colors.surface,
  },
  loadMoreText: { fontSize: 15, color: colors.brandInk, fontWeight: '600' },
  bulkBar: {
    backgroundColor: colors.brandInk,
    padding: space.lg,
    gap: space.sm,
  },
  bulkBarText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  bulkActions: { flexDirection: 'row', gap: space.sm },
  bulkButton: {
    backgroundColor: colors.surface,
    borderRadius: radius.chip,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
  },
  bulkButtonDanger: { backgroundColor: '#FECACA' },
  bulkButtonText: { fontSize: 14, fontWeight: '600', color: colors.brandInk },
  bulkButtonTextDanger: { color: colors.danger },
  bulkError: { color: colors.danger, fontSize: 14 },
  confirmHint: { fontSize: 14, color: colors.muted },
  sheetBackdrop: { flex: 1, backgroundColor: 'rgba(20,32,29,0.45)', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    padding: space.xl,
    gap: space.md,
    maxHeight: '85%',
  },
  sheetTitle: { fontSize: 18, fontWeight: '700', color: colors.ink },
  label: { fontSize: 14, fontWeight: '600', color: colors.brandInk, marginTop: space.sm },
  sheetInput: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.chip,
    paddingHorizontal: space.md,
    paddingVertical: space.md,
    fontSize: 16,
    color: colors.ink,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  chip: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.chip,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
  },
  chipOn: { backgroundColor: colors.accentAmberBg, borderColor: colors.accentAmber },
  chipText: { fontSize: 13, color: colors.ink },
  sheetActions: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: space.md },
  sheetApply: {
    backgroundColor: colors.brand,
    borderRadius: radius.chip,
    paddingHorizontal: space.xl,
    paddingVertical: space.md,
  },
  sheetApplyText: { color: '#fff', fontSize: 15, fontWeight: '600' },
});
