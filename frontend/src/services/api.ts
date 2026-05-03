const API_BASE = 'http://localhost:3000'; // TODO: make configurable
const AUTH_TOKEN = 'test-token'; // TODO: secure storage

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
};
