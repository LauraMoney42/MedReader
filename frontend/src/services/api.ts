const API_BASE = 'https://readwise-backend-production-e682.up.railway.app';
const AUTH_TOKEN = process.env.EXPO_PUBLIC_AUTH_TOKEN || '';

async function apiPost(endpoint: string, body: object) {
  const res = await fetch(`${API_BASE}${endpoint}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${AUTH_TOKEN}`,
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || `HTTP ${res.status}`);
  }
  return res.json();
}

export const api = {
  extract: (url: string) => apiPost('/api/extract', { url }),
  summarize: (text: string) => apiPost('/api/summarize', { text }),
  generateLessons: (topic: string, lessonCount: number, durationMinutes: number) =>
    apiPost('/api/generate', { topic, lessonCount, durationMinutes }),
  tts: (text: string, voice?: string, speed?: number) =>
    apiPost('/api/tts', { text, voice, speed }),
  style: (text: string, mode: 'direct' | 'podcast' | 'lesson') =>
    apiPost('/api/style', { text, mode }),
  factCheck: (sourceText: string, generatedText: string) =>
    apiPost('/api/fact-check', { sourceText, generatedText }),
};
