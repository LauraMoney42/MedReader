import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  FlatList,
} from 'react-native';
import { colors, spacing, typography, radius } from '../theme';
import { useAppStore } from '../store/useAppStore';
import { Paper, Lesson } from '../types';

export default function LibraryScreen({ navigation }: any) {
  const papers = useAppStore((s) => s.papers);
  const lessons = useAppStore((s) => s.lessons);
  const setCurrentItem = useAppStore((s) => s.setCurrentItem);

  const allItems: (Paper | Lesson)[] = [...papers, ...lessons].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  const renderItem = ({ item }: { item: Paper | Lesson }) => {
    const isPaper = 'sourceUrl' in item;
    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() => {
          setCurrentItem(item);
          navigation.navigate('Player');
        }}
      >
        <Text style={styles.cardTitle} numberOfLines={2}>
          {item.title}
        </Text>
        <Text style={styles.cardMeta}>
          {isPaper ? '📄 Article' : '🎓 Lesson'} · {new Date(item.createdAt).toLocaleDateString()}
        </Text>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <Text style={styles.header}>Library</Text>
      <FlatList
        data={allItems}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyText}>No saved content yet</Text>
            <Text style={styles.emptySub}>
              Paste a URL or generate lessons to get started
            </Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg, padding: spacing.lg },
  header: { ...typography.h1, color: colors.text, marginBottom: spacing.lg },
  list: { gap: spacing.md },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardTitle: { ...typography.h3, color: colors.text, marginBottom: spacing.sm },
  cardMeta: { ...typography.caption, color: colors.textMuted },
  empty: { flex: 1, justifyContent: 'center', alignItems: 'center', marginTop: spacing.xxl },
  emptyText: { ...typography.h2, color: colors.textSecondary, marginBottom: spacing.sm },
  emptySub: { ...typography.bodySmall, color: colors.textMuted, textAlign: 'center' },
});
