import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { colors, spacing, typography, radius } from '../theme';
import { api } from '../services/api';
import { useAppStore } from '../store/useAppStore';
import { AudioSegment } from '../types';

type AppMode = 'direct' | 'podcast' | 'lesson' | 'course';

interface ModeCard {
  key: AppMode;
  title: string;
  subtitle: string;
  description: string;
}

const MODES: ModeCard[] = [
  {
    key: 'direct',
    title: 'Read Article',
    subtitle: 'Direct',
    description: 'Single narrator reads the article verbatim',
  },
  {
    key: 'podcast',
    title: 'Podcast',
    subtitle: '2 Hosts',
    description: 'Alex & Sam discuss the article conversationally',
  },
  {
    key: 'lesson',
    title: 'Lesson',
    subtitle: 'Hank Green Style',
    description: 'Engaging teacher with analogies & energy',
  },
  {
    key: 'course',
    title: 'Create Course',
    subtitle: 'Curriculum',
    description: 'Generate a full lesson series on any topic',
  },
];

export default function HomeScreen({ navigation }: any) {
  const [url, setUrl] = useState('');
  const [topic, setTopic] = useState('');
  const [lessonCount, setLessonCount] = useState('5');
  const [duration, setDuration] = useState('30');
  const [loading, setLoading] = useState(false);
  const [selectedMode, setSelectedMode] = useState<AppMode>('direct');

  const addPaper = useAppStore((s) => s.addPaper);
  const addLesson = useAppStore((s) => s.addLesson);
  const setCurrentItem = useAppStore((s) => s.setCurrentItem);
  const voice = useAppStore((s) => s.voice);
  const setNarrationMode = useAppStore((s) => s.setNarrationMode);

  const handleExtract = async () => {
    if (!url.trim()) return;
    setLoading(true);
    try {
      const narrationMode = selectedMode as 'direct' | 'podcast' | 'lesson';
      setNarrationMode(narrationMode);

      const { title, text } = await api.extract(url.trim());
      const { segments: styledSegments } = await api.style(text, narrationMode);

      const audioSegments: AudioSegment[] = [];
      let idx = 0;
      for (const seg of styledSegments.slice(0, 5)) {
        const ttsRes = await api.tts(seg.text, seg.voice || voice);
        audioSegments.push({
          index: idx++,
          text: seg.text,
          audioBase64: ttsRes.audio,
          durationMs: estimateDuration(seg.text),
        });
      }

      const paper = {
        id: Date.now().toString(),
        title,
        sourceUrl: url,
        text,
        audioSegments,
        createdAt: new Date().toISOString(),
        playbackPositionMs: 0,
        sourceType: 'extracted' as const,
      };

      addPaper(paper);
      setCurrentItem(paper);
      setUrl('');
      navigation.navigate('Player');
    } catch (err: any) {
      alert(err.message || 'Failed to extract article');
    } finally {
      setLoading(false);
    }
  };

  const handleGenerate = async () => {
    if (!topic.trim()) return;
    setLoading(true);
    try {
      const { lessons: generated } = await api.generateLessons(
        topic.trim(),
        parseInt(lessonCount) || 5,
        parseInt(duration) || 30
      );

      const lesson = generated[0];
      const fullText = lesson.sections.map((s: any) => s.text).join('\n\n');
      const { segments: styledSegments } = await api.style(fullText, 'lesson');

      const audioSegments: AudioSegment[] = [];
      let idx = 0;
      for (const seg of styledSegments.slice(0, 5)) {
        const ttsRes = await api.tts(seg.text, seg.voice || voice);
        audioSegments.push({
          index: idx++,
          text: seg.text,
          audioBase64: ttsRes.audio,
          durationMs: estimateDuration(seg.text),
        });
      }

      const lessonObj = {
        id: Date.now().toString(),
        topic: topic.trim(),
        title: lesson.title,
        sections: lesson.sections,
        audioSegments,
        createdAt: new Date().toISOString(),
        sourceType: 'generated' as const,
      };

      addLesson(lessonObj);
      setCurrentItem(lessonObj);
      setTopic('');
      navigation.navigate('Player');
    } catch (err: any) {
      alert(err.message || 'Failed to generate lessons');
    } finally {
      setLoading(false);
    }
  };

  const isCourse = selectedMode === 'course';

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <Text style={styles.logo}>ReadWise</Text>
        <Text style={styles.tagline}>Read smarter. Listen deeper.</Text>

        <View style={styles.cardsGrid}>
          {MODES.map((mode) => {
            const active = selectedMode === mode.key;
            return (
              <TouchableOpacity
                key={mode.key}
                style={[styles.card, active && styles.cardActive]}
                onPress={() => setSelectedMode(mode.key)}
                activeOpacity={0.8}
              >
                <View style={styles.cardHeader}>
                  <Text style={[styles.cardTitle, active && styles.cardTitleActive]}>
                    {mode.title}
                  </Text>
                  <View style={[styles.badge, active && styles.badgeActive]}>
                    <Text style={[styles.badgeText, active && styles.badgeTextActive]}>
                      {mode.subtitle}
                    </Text>
                  </View>
                </View>
                <Text style={styles.cardDescription}>{mode.description}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={styles.divider} />

        {isCourse ? (
          <View style={styles.formSection}>
            <Text style={styles.sectionLabel}>What do you want to learn?</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. Anatomy and Physiology"
              placeholderTextColor={colors.textMuted}
              value={topic}
              onChangeText={setTopic}
            />
            <View style={styles.row}>
              <View style={styles.half}>
                <Text style={styles.label}>Lessons</Text>
                <TextInput
                  style={styles.input}
                  value={lessonCount}
                  onChangeText={setLessonCount}
                  keyboardType="number-pad"
                />
              </View>
              <View style={styles.half}>
                <Text style={styles.label}>Minutes each</Text>
                <TextInput
                  style={styles.input}
                  value={duration}
                  onChangeText={setDuration}
                  keyboardType="number-pad"
                />
              </View>
            </View>
            <TouchableOpacity
              style={[styles.actionBtn, loading && styles.actionBtnDisabled]}
              onPress={handleGenerate}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.actionBtnText}>Generate Course</Text>
              )}
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.formSection}>
            <Text style={styles.sectionLabel}>
              Paste an article URL to {MODES.find(m => m.key === selectedMode)?.title.toLowerCase()}
            </Text>
            <TextInput
              style={styles.input}
              placeholder="https://www.ninds.nih.gov/health-information/..."
              placeholderTextColor={colors.textMuted}
              value={url}
              onChangeText={setUrl}
              autoCapitalize="none"
              keyboardType="url"
            />
            <TouchableOpacity
              style={[styles.actionBtn, loading && styles.actionBtnDisabled]}
              onPress={handleExtract}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.actionBtnText}>
                  {selectedMode === 'direct' && 'Read Article Aloud'}
                  {selectedMode === 'podcast' && 'Generate Podcast Episode'}
                  {selectedMode === 'lesson' && 'Generate Lesson'}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function estimateDuration(text: string): number {
  const words = text.split(/\s+/).length;
  return Math.round((words / 150) * 60 * 1000);
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  scroll: { padding: spacing.lg, paddingTop: spacing.xxl },
  logo: { ...typography.display, color: colors.text, textAlign: 'center', marginBottom: spacing.sm },
  tagline: { ...typography.body, color: colors.textSecondary, textAlign: 'center', marginBottom: spacing.xl },

  cardsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
    marginBottom: spacing.lg,
  },
  card: {
    width: '47%',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 2,
    borderColor: colors.border,
  },
  cardActive: {
    borderColor: colors.primary,
    backgroundColor: '#EEF2FF',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  cardTitle: {
    ...typography.h3,
    color: colors.text,
    flex: 1,
  },
  cardTitleActive: {
    color: colors.primary,
  },
  badge: {
    backgroundColor: colors.surfaceLight,
    borderRadius: radius.full,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
  },
  badgeActive: {
    backgroundColor: colors.primary,
  },
  badgeText: {
    ...typography.caption,
    color: colors.textSecondary,
    fontSize: 10,
  },
  badgeTextActive: {
    color: '#FFFFFF',
  },
  cardDescription: {
    ...typography.bodySmall,
    color: colors.textMuted,
    lineHeight: 18,
  },

  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: spacing.md,
  },

  formSection: {
    marginTop: spacing.sm,
  },
  sectionLabel: {
    ...typography.h2,
    color: colors.text,
    marginBottom: spacing.md,
  },
  label: {
    ...typography.caption,
    color: colors.textSecondary,
    marginBottom: spacing.sm,
    marginTop: spacing.md,
  },
  input: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    color: colors.text,
    fontSize: typography.body.fontSize,
    borderWidth: 1,
    borderColor: colors.border,
  },
  row: { flexDirection: 'row', gap: spacing.md },
  half: { flex: 1 },
  actionBtn: {
    backgroundColor: colors.primary,
    borderRadius: radius.lg,
    padding: spacing.lg,
    alignItems: 'center',
    marginTop: spacing.xl,
  },
  actionBtnDisabled: { opacity: 0.6 },
  actionBtnText: { ...typography.button, color: '#FFFFFF' },
});
