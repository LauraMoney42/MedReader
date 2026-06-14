import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Paper, Lesson, VoiceOption } from '../types';

interface AppState {
  papers: Paper[];
  lessons: Lesson[];
  currentItem: Paper | Lesson | null;
  currentSegmentIndex: number;
  isPlaying: boolean;
  playbackSpeed: number;
  voice: VoiceOption;
  narrationMode: 'direct' | 'podcast' | 'lesson';
  addPaper: (paper: Paper) => void;
  addLesson: (lesson: Lesson) => void;
  removePaper: (id: string) => void;
  removeLesson: (id: string) => void;
  setCurrentItem: (item: Paper | Lesson | null) => void;
  setSegmentIndex: (index: number) => void;
  setIsPlaying: (playing: boolean) => void;
  setPlaybackSpeed: (speed: number) => void;
  setVoice: (voice: VoiceOption) => void;
  setNarrationMode: (mode: 'direct' | 'podcast' | 'lesson') => void;
  clearLibrary: () => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      papers: [],
      lessons: [],
      currentItem: null,
      currentSegmentIndex: 0,
      isPlaying: false,
      playbackSpeed: 1.0,
      voice: 'nova',
      narrationMode: 'direct',

      addPaper: (paper) => set((s) => ({ papers: [paper, ...s.papers] })),
      addLesson: (lesson) => set((s) => ({ lessons: [lesson, ...s.lessons] })),
      removePaper: (id) =>
        set((s) => ({ papers: s.papers.filter((p) => p.id !== id) })),
      removeLesson: (id) =>
        set((s) => ({ lessons: s.lessons.filter((l) => l.id !== id) })),
      setCurrentItem: (item) =>
        set({ currentItem: item, currentSegmentIndex: 0 }),
      setSegmentIndex: (index) => set({ currentSegmentIndex: index }),
      setIsPlaying: (playing) => set({ isPlaying: playing }),
      setPlaybackSpeed: (speed) => set({ playbackSpeed: speed }),
      setVoice: (voice) => set({ voice }),
      setNarrationMode: (mode) => set({ narrationMode: mode }),
      clearLibrary: () => set({ papers: [], lessons: [], currentItem: null }),
    }),
    {
      name: 'readwise-storage',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        papers: state.papers,
        lessons: state.lessons,
        voice: state.voice,
        playbackSpeed: state.playbackSpeed,
        narrationMode: state.narrationMode,
      }),
    }
  )
);
