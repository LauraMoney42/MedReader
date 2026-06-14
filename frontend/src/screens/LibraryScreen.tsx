import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  Alert,
} from 'react-native';
import { colors, spacing, typography, radius } from '../theme';
import { useAppStore } from '../store/useAppStore';
import { Paper, Lesson } from '../types';

export default function LibraryScreen({ navigation }: any) {
  const papers = useAppStore((s) => s.papers);
  const lessons = useAppStore((s) => s.lessons);
  const setCurrentItem = useAppStore((s) => s.setCurrentItem);
  const removePaper = useAppStore((s) => s.removePaper);
  const removeLesson = useAppStore((s) => s.removeLesson);
  const clearLibrary = useAppStore((s) => s.clearLibrary);

  const allItems: (Paper | Lesson)[] = [...papers, ...lessons].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  const handleDelete = (item: Paper | Lesson) => {
    const isPaper = 'sourceUrl' in item;
    Alert.alert(
      'Delete Item',
      `Remove "${item.title}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            if (isPaper) removePaper(item.id);
            else removeLesson(item.id);
          },
        },
      ]
    );
  };

  const handleClearAll = () => {
    Alert.alert(
      'Clear Library',
      'Delete all saved content? This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Clear All', style: 'destructive', onPress: clearLibrary },
      ]
    );
  };

  const renderItem = ({ item }: { item: Paper | Lesson }) => {
    const isPaper = 'sourceUrl' in item;
    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() => {
          setCurrentItem(item);
          navigation.navigate('Player');
        }}
        onLongPress={() => handleDelete(item)}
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

  const ListHeader = () =>
    allItems.length > 0 ? (
      <TouchableOpacity style={styles.clearBtn} onPress={handleClearAll}>
        <Text style={styles.clearText}>Clear All</Text>
      </TouchableOpacity>
    ) : null;

  return (
    <View style={styles.container}>
      <Text style={styles.header}>Library</Text>
      <FlatList
        data={allItems}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
        ListHeaderComponent={ListHeader}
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
  clearBtn: { alignSelf: 'flex-end', marginBottom: spacing.md },
  clearText: { ...typography.caption, color: colors.textMuted },
});
