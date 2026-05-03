import { create } from 'zustand';
import { Paper, Lesson, VoiceOption } from '../types';

interface AppState {
  papers: Paper[];
  lessons: Lesson[];
  currentItem: Paper | Lesson | null;
  currentSegmentIndex: number;
  isPlaying: boolean;
  playbackSpeed: number;
  voice: VoiceOption;
  addPaper: (paper: Paper) => void;
  addLesson: (lesson: Lesson) => void;
  setCurrentItem: (item: Paper | Lesson | null) => void;
  setSegmentIndex: (index: number) => void;
  setIsPlaying: (playing: boolean) => void;
  setPlaybackSpeed: (speed: number) => void;
  setVoice: (voice: VoiceOption) => void;
}

export const useAppStore = create<AppState>((set) => ({
  papers: [],
  lessons: [],
  currentItem: null,
  currentSegmentIndex: 0,
  isPlaying: false,
  playbackSpeed: 1.0,
  voice: 'nova',

  addPaper: (paper) => set((s) => ({ papers: [paper, ...s.papers] })),
  addLesson: (lesson) => set((s) => ({ lessons: [lesson, ...s.lessons] })),
  setCurrentItem: (item) => set({ currentItem: item, currentSegmentIndex: 0 }),
  setSegmentIndex: (index) => set({ currentSegmentIndex: index }),
  setIsPlaying: (playing) => set({ isPlaying: playing }),
  setPlaybackSpeed: (speed) => set({ playbackSpeed: speed }),
  setVoice: (voice) => set({ voice }),
}));
