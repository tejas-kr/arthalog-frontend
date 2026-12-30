import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import type { TransactionOut } from '../api/types';
import { formatPaise } from '../lib/money';
import { categoryColor, colors, radius, space } from '../theme';

interface Props {
  tx: TransactionOut;
  onPress: () => void;
  onLongPress?: () => void;
  selectable?: boolean;
  selected?: boolean;
}

export function TransactionRow({ tx, onPress, onLongPress, selectable, selected }: Props) {
  const isCredit = tx.direction === 'CREDIT';
  const notDefined = tx.category === 'NOT DEFINED';
  return (
    <TouchableOpacity
      style={[styles.row, selected && styles.rowSelected]}
      onPress={onPress}
      onLongPress={onLongPress}
      activeOpacity={0.7}
    >
      {selectable ? (
        <View style={[styles.checkbox, selected && styles.checkboxOn]}>
          {selected ? <Text style={styles.checkmark}>✓</Text> : null}
        </View>
      ) : (
        <View
          style={[styles.dot, { backgroundColor: categoryColor(tx.category) }]}
        />
      )}
      <View style={styles.main}>
        <Text numberOfLines={1} style={styles.description}>
          {tx.description}
        </Text>
        <View style={styles.meta}>
          <Text
            style={[
              styles.category,
              notDefined ? styles.categoryWarn : styles.categoryNormal,
            ]}
          >
            {tx.category}
          </Text>
          <View
            style={[
              styles.badge,
              tx.source === 'BANK_STATEMENT' ? styles.badgeBank : styles.badgeManual,
            ]}
          >
            <Text
              style={[
                styles.badgeText,
                tx.source === 'BANK_STATEMENT' ? styles.badgeBankText : styles.badgeManualText,
              ]}
            >
              {tx.source === 'BANK_STATEMENT' ? 'Bank' : 'Manual'}
            </Text>
          </View>
          {tx.recurrence === 'RECURRING' ? <Text style={styles.recurring}>↻</Text> : null}
        </View>
      </View>
      <Text
        style={[styles.amount, isCredit ? styles.amountCredit : styles.amountDebit]}
      >
        {isCredit ? '+' : '−'}
        {formatPaise(tx.amount_paise)}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingVertical: space.md,
    paddingHorizontal: space.lg,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    minHeight: 56,
  },
  rowSelected: { backgroundColor: '#EFF6F3' },
  dot: { width: 12, height: 12, borderRadius: 6 },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: colors.muted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxOn: { backgroundColor: colors.brand, borderColor: colors.brand },
  checkmark: { color: '#fff', fontSize: 13, fontWeight: '700' },
  main: { flex: 1 },
  description: { fontSize: 17, color: colors.ink },
  meta: { flexDirection: 'row', alignItems: 'center', gap: space.sm, marginTop: 2 },
  category: { fontSize: 13 },
  categoryWarn: { color: colors.accentAmber, fontWeight: '600' },
  categoryNormal: { color: colors.muted },
  badge: {
    borderRadius: radius.chip,
    paddingHorizontal: space.sm,
    paddingVertical: 1,
  },
  badgeManual: { backgroundColor: '#E6F2EE' },
  badgeBank: { backgroundColor: colors.bankVioletBg },
  badgeText: { fontSize: 11, fontWeight: '600' },
  badgeManualText: { color: colors.brandInk },
  badgeBankText: { color: colors.bankViolet },
  recurring: { fontSize: 13, color: colors.muted },
  amount: { fontSize: 15, fontVariant: ['tabular-nums'], color: colors.ink },
  amountDebit: { color: colors.ink },
  amountCredit: { color: colors.brand },
});
