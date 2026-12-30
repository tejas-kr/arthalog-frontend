// Shared add/edit form (DESIGN.md W04/W05). Validation mirrors schemas.py:
// amount > 0, date required, description/category non-blank, defaults
// category=NOT DEFINED, recurrence=ONE_TIME, direction=DEBIT.
import { useState } from 'react';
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
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { router } from 'expo-router';
import { transactionsApi } from '../api/transactions';
import type { Direction, Recurrence, TransactionCreate, TransactionOut } from '../api/types';
import { ApiError } from '../api/client';
import { daysAgoISO, isValidISODate, todayISO } from '../lib/date';
import { paiseToRupees, rupeesToPaise } from '../lib/money';
import { categoryPresets, colors, radius, space } from '../theme';

const formSchema = z.object({
  amountRupees: z
    .string()
    .trim()
    .refine((v) => rupeesToPaise(v) !== null, 'Enter an amount greater than 0'),
  date: z.string().trim().refine(isValidISODate, 'Use a valid date (YYYY-MM-DD)'),
  description: z.string().trim().min(1, 'Description is required'),
  category: z.string().trim().min(1, 'Category is required'),
  recurrence: z.enum(['ONE_TIME', 'RECURRING']),
  direction: z.enum(['DEBIT', 'CREDIT']),
  notes: z.string(),
});

type FormValues = z.infer<typeof formSchema>;

interface Props {
  initial?: TransactionOut;
}

function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { label: string; value: T }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <View style={styles.segmented}>
      {options.map((opt) => (
        <TouchableOpacity
          key={opt.value}
          style={[styles.segment, value === opt.value && styles.segmentOn]}
          onPress={() => onChange(opt.value)}
        >
          <Text style={[styles.segmentText, value === opt.value && styles.segmentTextOn]}>
            {opt.label}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

export function TransactionForm({ initial }: Props) {
  const queryClient = useQueryClient();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      amountRupees: initial ? paiseToRupees(initial.amount_paise) : '',
      date: initial?.date ?? todayISO(),
      description: initial?.description ?? '',
      category: initial?.category ?? 'NOT DEFINED',
      recurrence: (initial?.recurrence ?? 'ONE_TIME') as Recurrence,
      direction: (initial?.direction ?? 'DEBIT') as Direction,
      notes: initial?.notes ?? '',
    },
  });

  const category = watch('category');
  const recurrence = watch('recurrence');
  const direction = watch('direction');

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ['transactions'] });
    void queryClient.invalidateQueries({ queryKey: ['transaction', initial?.id] });
  };

  const createMutation = useMutation({
    mutationFn: (data: TransactionCreate) => transactionsApi.create(data),
    onSuccess: () => {
      invalidate();
      router.back();
    },
    onError: (e) => setServerError(e instanceof ApiError ? e.message : 'Could not save. Try again.'),
  });

  const updateMutation = useMutation({
    mutationFn: (data: TransactionCreate) => transactionsApi.update(initial!.id, data),
    onSuccess: () => {
      invalidate();
      router.back();
    },
    onError: (e) => setServerError(e instanceof ApiError ? e.message : 'Could not save. Try again.'),
  });

  const busy = isSubmitting || createMutation.isPending || updateMutation.isPending;

  const onSubmit = handleSubmit((values) => {
    setServerError(null);
    const amount_paise = rupeesToPaise(values.amountRupees);
    if (amount_paise === null) return;
    const payload: TransactionCreate = {
      date: values.date.trim(),
      description: values.description.trim(),
      amount_paise,
      direction: values.direction,
      category: values.category.trim(),
      recurrence: values.recurrence,
      notes: values.notes.trim() ? values.notes.trim() : null,
    };
    if (initial) updateMutation.mutate(payload);
    else createMutation.mutate(payload);
  });

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.label}>Amount *</Text>
        <Controller
          control={control}
          name="amountRupees"
          render={({ field: { onChange, onBlur, value } }) => (
            <TextInput
              style={styles.amountInput}
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              keyboardType="decimal-pad"
              placeholder="0"
              placeholderTextColor={colors.muted}
              returnKeyType="done"
            />
          )}
        />
        {errors.amountRupees ? (
          <Text style={styles.error}>{errors.amountRupees.message}</Text>
        ) : null}

        <Text style={styles.label}>Date *</Text>
        <Controller
          control={control}
          name="date"
          render={({ field: { onChange, onBlur, value } }) => (
            <TextInput
              style={styles.input}
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              placeholder="YYYY-MM-DD"
              placeholderTextColor={colors.muted}
              autoCapitalize="none"
            />
          )}
        />
        <View style={styles.chips}>
          <TouchableOpacity
            style={styles.chip}
            onPress={() => setValue('date', todayISO(), { shouldValidate: true })}
          >
            <Text style={styles.chipText}>Today</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.chip}
            onPress={() => setValue('date', daysAgoISO(1), { shouldValidate: true })}
          >
            <Text style={styles.chipText}>Yesterday</Text>
          </TouchableOpacity>
        </View>
        {errors.date ? <Text style={styles.error}>{errors.date.message}</Text> : null}

        <Text style={styles.label}>Description / Merchant *</Text>
        <Controller
          control={control}
          name="description"
          render={({ field: { onChange, onBlur, value } }) => (
            <TextInput
              style={styles.input}
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              placeholder="e.g. Swiggy, rent, petrol"
              placeholderTextColor={colors.muted}
            />
          )}
        />
        {errors.description ? (
          <Text style={styles.error}>{errors.description.message}</Text>
        ) : null}

        <Text style={styles.label}>Category</Text>
        <View style={styles.chips}>
          {categoryPresets.map((preset) => (
            <TouchableOpacity
              key={preset}
              style={[styles.chip, category === preset && styles.chipOn]}
              onPress={() => setValue('category', preset, { shouldValidate: true })}
            >
              <Text style={[styles.chipText, category === preset && styles.chipTextOn]}>
                {preset}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
        <Controller
          control={control}
          name="category"
          render={({ field: { onChange, onBlur, value } }) => (
            <TextInput
              style={styles.input}
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              placeholder="Custom category"
              placeholderTextColor={colors.muted}
              autoCapitalize="words"
            />
          )}
        />
        {errors.category ? <Text style={styles.error}>{errors.category.message}</Text> : null}

        <Text style={styles.label}>Recurrence</Text>
        <Segmented<Recurrence>
          options={[
            { label: 'One time', value: 'ONE_TIME' },
            { label: 'Recurring', value: 'RECURRING' },
          ]}
          value={recurrence}
          onChange={(v) => setValue('recurrence', v, { shouldValidate: true })}
        />

        <Text style={styles.label}>Type</Text>
        <Segmented<Direction>
          options={[
            { label: 'Expense', value: 'DEBIT' },
            { label: 'Credit', value: 'CREDIT' },
          ]}
          value={direction}
          onChange={(v) => setValue('direction', v, { shouldValidate: true })}
        />

        <Text style={styles.label}>Notes</Text>
        <Controller
          control={control}
          name="notes"
          render={({ field: { onChange, onBlur, value } }) => (
            <TextInput
              style={[styles.input, styles.notes]}
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              placeholder="Optional"
              placeholderTextColor={colors.muted}
              multiline
            />
          )}
        />

        {serverError ? <Text style={styles.serverError}>{serverError}</Text> : null}
      </ScrollView>
      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.save, busy && styles.saveDisabled]}
          onPress={() => void onSubmit()}
          disabled={busy}
        >
          <Text style={styles.saveText}>
            {busy ? 'Saving…' : initial ? 'Save changes' : 'Save expense'}
          </Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.bg },
  content: { padding: space.lg, gap: space.xs },
  label: { fontSize: 14, fontWeight: '600', color: colors.brandInk, marginTop: space.md },
  amountInput: {
    fontSize: 28,
    fontWeight: '700',
    color: colors.ink,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.card,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
  },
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
  notes: { minHeight: 72, textAlignVertical: 'top' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginVertical: space.sm },
  chip: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    borderRadius: radius.chip,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
  },
  chipOn: { backgroundColor: colors.accentAmberBg, borderColor: colors.accentAmber },
  chipText: { fontSize: 13, color: colors.ink },
  chipTextOn: { color: colors.accentAmber, fontWeight: '600' },
  segmented: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.chip,
    overflow: 'hidden',
  },
  segment: { flex: 1, paddingVertical: space.md, alignItems: 'center' },
  segmentOn: { backgroundColor: colors.brand },
  segmentText: { fontSize: 15, color: colors.ink },
  segmentTextOn: { color: '#fff', fontWeight: '600' },
  error: { color: colors.danger, fontSize: 13 },
  serverError: { color: colors.danger, fontSize: 14, marginTop: space.md },
  footer: {
    padding: space.lg,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  save: {
    backgroundColor: colors.brand,
    borderRadius: radius.card,
    paddingVertical: space.md,
    alignItems: 'center',
  },
  saveDisabled: { opacity: 0.6 },
  saveText: { color: '#fff', fontSize: 16, fontWeight: '600' },
});
