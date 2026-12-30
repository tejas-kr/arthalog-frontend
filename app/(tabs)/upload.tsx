// W06 Upload — stub until backend FR-3/4 (statement upload + LLM extraction) lands.
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, space } from '../../src/theme';

export default function UploadScreen() {
  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={styles.card}>
        <Ionicons name="cloud-upload-outline" size={44} color={colors.brand} />
        <Text style={styles.title}>Upload bank statement</Text>
        <Text style={styles.body}>
          PDF · CSV · XLSX · JPG · PNG — max 20 MB. Any bank supported, no template setup.
        </Text>
        <TouchableOpacity style={[styles.button, styles.buttonDisabled]} disabled>
          <Text style={styles.buttonText}>Upload (coming soon)</Text>
        </TouchableOpacity>
        <Text style={styles.note}>
          Statement upload and LLM extraction are not built in the backend yet (FR-3/FR-4 in
          requirements.md). This screen is deliberately a stub — no file is picked or sent.
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Recent uploads</Text>
        <Text style={styles.body}>Nothing here yet — uploads will appear once extraction is available.</Text>
      </View>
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
    gap: space.md,
    alignItems: 'flex-start',
  },
  title: { fontSize: 20, fontWeight: '700', color: colors.ink },
  sectionTitle: { fontSize: 17, fontWeight: '700', color: colors.ink },
  body: { fontSize: 15, color: colors.muted },
  button: {
    backgroundColor: colors.brand,
    borderRadius: radius.card,
    paddingHorizontal: space.xl,
    paddingVertical: space.md,
  },
  buttonDisabled: { opacity: 0.5 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  note: { fontSize: 13, color: colors.accentAmber },
});
