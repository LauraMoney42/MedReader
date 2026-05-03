# MedReader — Architecture

A mobile app that reads medical papers and educational content aloud in a natural AI voice.

## Core Features

1. **Paste a URL** → extract article text → read aloud
2. **Generate lessons** → "Create 12 30-min lessons on anatomy" → AI generates structured content → read aloud
3. **Human-like voice** — OpenAI `tts-1-hd` via proxy (reuses TicBuddy pattern)
4. **Smart extraction** — strips menus, ads, comments; keeps only main article
5. **Read-along highlighting** — word-level sync as audio plays
6. **Library** — save papers and lessons for offline playback

## Stack

| Layer | Tech |
|-------|------|
| Frontend | Expo SDK ~54, React Native 0.81, TypeScript |
| Backend | Node.js 20+, Express, native `fetch()` |
| TTS | OpenAI `tts-1-hd` (nova voice) via proxy |
| Content Extraction | Jina AI Reader API (free, excellent article extraction) |
| Lesson Generation | Claude 3.5 Sonnet via backend |
| Database | Supabase (user library, bookmarks, progress) |
| Auth | Supabase Auth (email/password + magic link) |

## Backend Endpoints

```
POST /api/extract        — { url } → { title, text, source }
POST /api/tts            — { text, voice?, speed? } → { audio: base64, format: "mp3" }
POST /api/generate       — { topic, lessonCount, durationMinutes } → { lessons: [{title, sections:[{heading, text}]}] }
POST /api/summarize      — { text } → { summary }
```

## Data Model

```typescript
interface Paper {
  id: string;
  user_id: string;
  title: string;
  source_url?: string;
  text: string;
  summary?: string;
  audio_segments: AudioSegment[]; // chunked for long content
  created_at: string;
  last_played_at?: string;
  playback_position_ms: number;
}

interface AudioSegment {
  index: number;
  text: string;
  audio_base64: string;
  duration_ms: number;
}

interface Lesson {
  id: string;
  user_id: string;
  topic: string;
  title: string;
  sections: LessonSection[];
  audio_segments: AudioSegment[];
  created_at: string;
}

interface LessonSection {
  heading: string;
  text: string;
}
```

## Content Extraction Strategy

**Primary:** Jina AI Reader API — `https://r.jina.ai/http://example.com/article`
- Free tier: 1M tokens/day
- Returns clean markdown of article content
- Strips ads, nav, comments automatically

**Fallback:** If Jina fails, use backend Readability (Mozilla's `@mozilla/readability`) with `jsdom`.

**TTS Chunking:**
- OpenAI TTS has a ~4000 char limit
- Split long articles into ~3500-char chunks at paragraph boundaries
- Synthesize each chunk separately
- Stitch audio segments client-side with gapless playback

## Voice

- Default: OpenAI `nova` voice (warm, natural)
- Options: `alloy`, `echo`, `fable`, `onyx`, `shimmer`
- Speed: 0.8x–1.5x
- Format: MP3, base64 in JSON response

## Project Structure

```
MedReader/
├── backend/          — Express proxy
│   ├── server.js
│   ├── package.json
│   ├── .env.example
│   └── README.md
├── frontend/         — Expo React Native app
│   ├── App.tsx
│   ├── src/
│   │   ├── screens/
│   │   ├── components/
│   │   ├── services/
│   │   ├── store/
│   │   └── theme/
│   ├── package.json
│   └── app.json
└── docs/
    └── ARCHITECTURE.md
```
