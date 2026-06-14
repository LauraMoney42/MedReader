export interface Paper {
  id: string;
  title: string;
  sourceUrl?: string;
  text: string;
  summary?: string;
  audioSegments: AudioSegment[];
  createdAt: string;
  lastPlayedAt?: string;
  playbackPositionMs: number;
  sourceType: 'extracted';
}

export interface AudioSegment {
  index: number;
  text: string;
  audioBase64: string;
  durationMs: number;
}

export interface Lesson {
  id: string;
  topic: string;
  title: string;
  sections: LessonSection[];
  audioSegments: AudioSegment[];
  createdAt: string;
  sourceType: 'generated';
}

export interface LessonSection {
  heading: string;
  text: string;
}

export type VoiceOption = 'nova' | 'alloy' | 'echo' | 'fable' | 'onyx' | 'shimmer';
