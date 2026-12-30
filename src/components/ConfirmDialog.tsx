import { Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { colors, radius, space } from '../theme';

interface Props {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  destructive?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel = 'Confirm',
  destructive,
  onCancel,
  onConfirm,
}: Props) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.message}>{message}</Text>
          <View style={styles.actions}>
            <TouchableOpacity style={styles.cancel} onPress={onCancel}>
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.confirm, destructive && styles.confirmDanger]}
              onPress={onConfirm}
            >
              <Text style={styles.confirmText}>{confirmLabel}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(20,32,29,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: space.xl,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    padding: space.xl,
    width: '100%',
    maxWidth: 420,
  },
  title: { fontSize: 18, fontWeight: '700', color: colors.ink },
  message: { fontSize: 15, color: colors.muted, marginTop: space.sm },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: space.md, marginTop: space.xl },
  cancel: { paddingHorizontal: space.lg, paddingVertical: space.sm },
  cancelText: { fontSize: 15, color: colors.brandInk, fontWeight: '600' },
  confirm: {
    backgroundColor: colors.brand,
    borderRadius: radius.chip,
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
  },
  confirmDanger: { backgroundColor: colors.danger },
  confirmText: { fontSize: 15, color: '#fff', fontWeight: '600' },
});
