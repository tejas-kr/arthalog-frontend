import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { colors, space } from '../theme';

interface Props {
  title: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({ title, message, actionLabel, onAction }: Props) {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>{title}</Text>
      {message ? <Text style={styles.message}>{message}</Text> : null}
      {actionLabel && onAction ? (
        <TouchableOpacity style={styles.action} onPress={onAction}>
          <Text style={styles.actionText}>{actionLabel}</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', padding: space.xxl, gap: space.sm },
  title: { fontSize: 17, fontWeight: '600', color: colors.ink, textAlign: 'center' },
  message: { fontSize: 14, color: colors.muted, textAlign: 'center' },
  action: {
    marginTop: space.md,
    backgroundColor: colors.brand,
    borderRadius: 12,
    paddingHorizontal: space.xl,
    paddingVertical: space.md,
  },
  actionText: { color: '#fff', fontSize: 15, fontWeight: '600' },
});
