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

export default function HomeScreen({ navigation }: any) {
  const [url, setUrl] = useState('');
  const [topic, setTopic] = useState('');
  const [lessonCount, setLessonCount] = useState('5');
  const [duration, setDuration] = useState('30');
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState<'url' | 'lessons'>('url');
  const addPaper = useAppStore((s) => s.addPaper);
  const addLesson = useAppStore((s) => s.addLesson);
  const setCurrentItem = useAppStore((s) => s.setCurrentItem);
  const voice = useAppStore((s) => s.voice);

  const handleExtract = async () => {
    if (!url.trim()) return;
    setLoading(true);
    try {
      const { title, text } = await api.extract(url.trim());
      const chunks = chunkText(text, 3500);
      const segments: AudioSegment[] = [];

      for (let i = 0; i < Math.min(chunks.length, 3); i++) {
        const seg = await api.tts(chunks[i], voice);
        segments.push({
          index: i,
          text: chunks[i],
          audioBase64: seg.audio,
          durationMs: estimateDuration(chunks[i]),
        });
      }

      const paper = {
        id: Date.now().toString(),
        title,
        sourceUrl: url,
        text,
        audioSegments: segments,
        createdAt: new Date().toISOString(),
        playbackPositionMs: 0,
      };

      addPaper(paper);
      setCurrentItem(paper);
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
      const chunks = chunkText(fullText, 3500);
      const segments: AudioSegment[] = [];

      for (let i = 0; i < Math.min(chunks.length, 3); i++) {
        const seg = await api.tts(chunks[i], voice);
        segments.push({
          index: i,
          text: chunks[i],
          audioBase64: seg.audio,
          durationMs: estimateDuration(chunks[i]),
        });
      }

      const lessonObj = {
        id: Date.now().toString(),
        topic: topic.trim(),
        title: lesson.title,
        sections: lesson.sections,
        audioSegments: segments,
        createdAt: new Date().toISOString(),
      };

      addLesson(lessonObj);
      setCurrentItem(lessonObj);
      navigation.navigate('Player');
    } catch (err: any) {
      alert(err.message || 'Failed to generate lessons');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <Text style={styles.logo}>📖 ReadWise</Text>
        <Text style={styles.tagline}>Read smarter. Listen deeper.</Text>

        <View style={styles.modeToggle}>
          <TouchableOpacity
            style={[styles.modeBtn, mode === 'url' && styles.modeBtnActive]}
            onPress={() => setMode('url')}
          >
            <Text style={[styles.modeText, mode === 'url' && styles.modeTextActive]}>
              Paste URL
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.modeBtn, mode === 'lessons' && styles.modeBtnActive]}
            onPress={() => setMode('lessons')}
          >
            <Text style={[styles.modeText, mode === 'lessons' && styles.modeTextActive]}>
              Generate Lessons
            </Text>
          </TouchableOpacity>
        </View>

        {mode === 'url' ? (
          <>
            <Text style={styles.label}>Article URL</Text>
            <TextInput
              style={styles.input}
              placeholder="https://pubmed.ncbi.nlm.nih.gov/..."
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
                <ActivityIndicator color={colors.text} />
              ) : (
                <Text style={styles.actionBtnText}>🎧 Read Article Aloud</Text>
              )}
            </TouchableOpacity>
          </>
        ) : (
          <>
            <Text style={styles.label}>What do you want to learn?</Text>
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
                <ActivityIndicator color={colors.text} />
              ) : (
                <Text style={styles.actionBtnText}>🎓 Generate & Listen</Text>
              )}
            </TouchableOpacity>
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function chunkText(text: string, maxChars: number): string[] {
  const chunks: string[] = [];
  const paragraphs = text.split(/\n{2,}/);
  let current = '';
  for (const para of paragraphs) {
    if ((current + para).length > maxChars && current.length > 0) {
      chunks.push(current.trim());
      current = para;
    } else {
      current += (current ? '\n\n' : '') + para;
    }
  }
  if (current.trim()) chunks.push(current.trim());
  return chunks;
}

function estimateDuration(text: string): number {
  const words = text.split(/\s+/).length;
  return Math.round((words / 150) * 60 * 1000); // ~150 wpm
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  scroll: { padding: spacing.lg, paddingTop: spacing.xxl },
  logo: { ...typography.display, color: colors.text, textAlign: 'center', marginBottom: spacing.sm },
  tagline: { ...typography.body, color: colors.textSecondary, textAlign: 'center', marginBottom: spacing.xl },
  modeToggle: { flexDirection: 'row', backgroundColor: colors.surface, borderRadius: radius.lg, marginBottom: spacing.lg },
  modeBtn: { flex: 1, paddingVertical: spacing.md, alignItems: 'center', borderRadius: radius.lg },
  modeBtnActive: { backgroundColor: colors.primary },
  modeText: { ...typography.bodySmall, color: colors.textSecondary },
  modeTextActive: { color: colors.text, fontWeight: '600' },
  label: { ...typography.caption, color: colors.textSecondary, marginBottom: spacing.sm, marginTop: spacing.md },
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
  actionBtnText: { ...typography.button, color: colors.text },
});
