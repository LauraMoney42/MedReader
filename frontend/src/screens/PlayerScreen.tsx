import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { Audio } from 'expo-av';
import { colors, spacing, typography, radius } from '../theme';
import { useAppStore } from '../store/useAppStore';
import { api } from '../services/api';

export default function PlayerScreen() {
  const currentItem = useAppStore((s) => s.currentItem);
  const segmentIndex = useAppStore((s) => s.currentSegmentIndex);
  const isPlaying = useAppStore((s) => s.isPlaying);
  const speed = useAppStore((s) => s.playbackSpeed);
  const voice = useAppStore((s) => s.voice);
  const setSegmentIndex = useAppStore((s) => s.setSegmentIndex);
  const setIsPlaying = useAppStore((s) => s.setIsPlaying);
  const setSpeed = useAppStore((s) => s.setPlaybackSpeed);

  const [sound, setSound] = useState<Audio.Sound | null>(null);
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(0);
  const [loading, setLoading] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const scrollRef = useRef<ScrollView>(null);

  const segments = currentItem?.audioSegments || [];
  const currentSegment = segments[segmentIndex];

  useEffect(() => {
    return () => {
      sound?.unloadAsync();
    };
  }, [sound]);

  useEffect(() => {
    if (currentSegment?.audioBase64) {
      loadAndPlay(currentSegment.audioBase64);
    }
  }, [segmentIndex, currentItem]);

  async function loadAndPlay(base64: string) {
    setLoading(true);
    await sound?.unloadAsync();

    const uri = `data:audio/mp3;base64,${base64}`;
    const { sound: newSound } = await Audio.Sound.createAsync(
      { uri },
      { shouldPlay: true, rate: speed },
      onPlaybackStatusUpdate
    );

    setSound(newSound);
    setIsPlaying(true);
    setLoading(false);
  }

  async function onPlaybackStatusUpdate(status: any) {
    if (status.isLoaded) {
      setPosition(status.positionMillis);
      setDuration(status.durationMillis || 0);
      if (status.didJustFinish) {
        const next = segmentIndex + 1;
        if (next < segments.length) {
          setSegmentIndex(next);
        } else {
          setIsPlaying(false);
        }
      }
    }
  }

  const togglePlay = async () => {
    if (!sound) return;
    if (isPlaying) {
      await sound.pauseAsync();
      setIsPlaying(false);
    } else {
      await sound.playAsync();
      setIsPlaying(true);
    }
  };

  const skipForward = () => {
    const next = Math.min(segmentIndex + 1, segments.length - 1);
    setSegmentIndex(next);
  };

  const skipBack = () => {
    const prev = Math.max(segmentIndex - 1, 0);
    setSegmentIndex(prev);
  };

  const changeSpeed = () => {
    const speeds = [0.8, 1.0, 1.25, 1.5];
    const idx = speeds.indexOf(speed);
    const next = speeds[(idx + 1) % speeds.length];
    setSpeed(next);
    sound?.setRateAsync(next, true);
  };

  const toggleMute = async () => {
    if (!sound) return;
    const next = !isMuted;
    await sound.setVolumeAsync(next ? 0 : 1);
    setIsMuted(next);
  };

  const formatTime = (ms: number) => {
    const s = Math.floor(ms / 1000);
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m}:${sec.toString().padStart(2, '0')}`;
  };

  if (!currentItem) {
    return (
      <View style={styles.center}>
        <Text style={styles.empty}>No content selected</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title} numberOfLines={2}>
        {currentItem.title}
      </Text>
      <Text style={styles.meta}>
        Segment {segmentIndex + 1} of {segments.length}
      </Text>

      {'sourceType' in currentItem && currentItem.sourceType === 'generated' && (
        <View style={styles.disclaimer}>
          <Text style={styles.disclaimerText}>
            AI-generated content. Verify facts independently before clinical use.
          </Text>
        </View>
      )}

      {'sourceUrl' in currentItem && currentItem.sourceUrl && (
        <Text style={styles.sourceLink} numberOfLines={1}>
          Source: {currentItem.sourceUrl}
        </Text>
      )}

      <ScrollView
        ref={scrollRef}
        style={styles.textScroll}
        contentContainerStyle={styles.textContent}
      >
        {segments.map((seg, i) => (
          <Text
            key={i}
            style={[
              styles.segmentText,
              i === segmentIndex && styles.segmentTextActive,
            ]}
          >
            {seg.text}
          </Text>
        ))}
      </ScrollView>

      <View style={styles.progressBar}>
        <View
          style={[
            styles.progressFill,
            { width: `${duration ? (position / duration) * 100 : 0}%` },
          ]}
        />
      </View>
      <View style={styles.timeRow}>
        <Text style={styles.time}>{formatTime(position)}</Text>
        <Text style={styles.time}>{formatTime(duration)}</Text>
      </View>

      <View style={styles.controls}>
        <TouchableOpacity onPress={skipBack}>
          <Text style={styles.controlIcon}>Prev</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={togglePlay} disabled={loading}>
          {loading ? (
            <ActivityIndicator color={colors.primary} size="large" />
          ) : (
            <Text style={styles.playIcon}>{isPlaying ? 'Pause' : 'Play'}</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity onPress={skipForward}>
          <Text style={styles.controlIcon}>Next</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.secondaryControls}>
        <TouchableOpacity style={styles.secondaryBtn} onPress={toggleMute}>
          <Text style={styles.secondaryText}>{isMuted ? 'Unmute' : 'Mute'}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.secondaryBtn} onPress={changeSpeed}>
          <Text style={styles.secondaryText}>{speed}× Speed</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg, padding: spacing.lg },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.bg },
  empty: { color: colors.textSecondary, fontSize: typography.h2.fontSize },
  title: { ...typography.h1, color: colors.text, marginBottom: spacing.sm },
  meta: { ...typography.caption, color: colors.textMuted, marginBottom: spacing.lg },
  textScroll: { flex: 1, marginBottom: spacing.lg },
  textContent: { paddingBottom: spacing.lg },
  segmentText: { ...typography.body, color: colors.textSecondary, marginBottom: spacing.md, lineHeight: 28 },
  segmentTextActive: { color: colors.text, fontWeight: '500' },
  progressBar: { height: 4, backgroundColor: colors.surfaceLight, borderRadius: radius.full, marginBottom: spacing.sm },
  progressFill: { height: '100%', backgroundColor: colors.primary, borderRadius: radius.full },
  timeRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: spacing.lg },
  time: { ...typography.caption, color: colors.textMuted },
  controls: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: spacing.xl, marginBottom: spacing.lg },
  controlIcon: { fontSize: 28, color: colors.text },
  playIcon: { fontSize: 48, color: colors.primary },
  secondaryControls: { flexDirection: 'row', justifyContent: 'center', gap: spacing.md, marginBottom: spacing.lg },
  secondaryBtn: { backgroundColor: colors.surface, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border },
  secondaryText: { ...typography.bodySmall, color: colors.text, fontWeight: '600' },
  disclaimer: {
    backgroundColor: '#b45309',
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  disclaimerText: {
    ...typography.caption,
    color: '#fff',
    textAlign: 'center',
  },
  sourceLink: {
    ...typography.caption,
    color: colors.primary,
    marginBottom: spacing.md,
  },
});
