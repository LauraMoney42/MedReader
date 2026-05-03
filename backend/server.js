/**
 * MedReader Backend
 * Express proxy for content extraction, lesson generation, and TTS.
 */

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const rateLimit = require('express-rate-limit');

const app = express();
const PORT = process.env.PORT || 3000;

// ─── Config ─────────────────────────────────────────────────────────────────

const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY;
const AUTH_TOKEN = process.env.AUTH_TOKEN;

if (!OPENAI_API_KEY || !AUTH_TOKEN) {
  console.error('❌ Missing required env vars: OPENAI_API_KEY, AUTH_TOKEN');
  process.exit(1);
}

// ─── Middleware ─────────────────────────────────────────────────────────────

app.use(cors());
app.use(bodyParser.json({ limit: '2mb' }));

const authMiddleware = (req, res, next) => {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (token !== AUTH_TOKEN) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  next();
};

const limiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  message: { error: 'Rate limit exceeded. Try again in a minute.' },
});

app.use(limiter);

// ─── Helper: Anthropic call ─────────────────────────────────────────────────

async function callClaude(systemPrompt, userMessage, maxTokens = 4000) {
  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': ANTHROPIC_API_KEY,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: 'claude-3-5-sonnet-20241022',
      max_tokens: maxTokens,
      system: systemPrompt,
      messages: [{ role: 'user', content: userMessage }],
    }),
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`Claude API error: ${response.status} — ${err}`);
  }

  const data = await response.json();
  return data.content?.[0]?.text || '';
}

// ─── Helper: Text chunking ──────────────────────────────────────────────────

function chunkText(text, maxChars = 3500) {
  const chunks = [];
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

// ─── POST /api/extract — Extract article from URL ───────────────────────────

app.post('/api/extract', authMiddleware, async (req, res) => {
  try {
    const { url } = req.body;
    if (!url || !url.startsWith('http')) {
      return res.status(400).json({ error: 'Valid URL required' });
    }

    // Jina AI Reader — free, excellent extraction
    const jinaUrl = `https://r.jina.ai/http://${url.replace(/^https?:\/\//, '')}`;
    const jinaRes = await fetch(jinaUrl, { timeout: 15000 });

    if (!jinaRes.ok) {
      return res.status(502).json({ error: 'Failed to fetch article content' });
    }

    const markdown = await jinaRes.text();

    // Parse title from first line if it looks like a title
    const lines = markdown.split('\n').filter(l => l.trim());
    const title = lines[0]?.startsWith('Title:')
      ? lines[0].replace('Title:', '').trim()
      : lines[0]?.substring(0, 120) || 'Untitled';

    const text = markdown.replace(/^Title:.*\n?/, '').trim();

    res.json({ title, text, source: url });
  } catch (err) {
    console.error('/api/extract error:', err);
    res.status(500).json({ error: err.message });
  }
});

// ─── POST /api/summarize — Summarize text ───────────────────────────────────

app.post('/api/summarize', authMiddleware, async (req, res) => {
  try {
    const { text } = req.body;
    if (!text || text.length < 50) {
      return res.status(400).json({ error: 'Text too short to summarize' });
    }

    const summary = await callClaude(
      'You are a medical research assistant. Summarize the following paper in 3-5 bullet points. Be concise and accurate.',
      text.substring(0, 12000)
    );

    res.json({ summary });
  } catch (err) {
    console.error('/api/summarize error:', err);
    res.status(500).json({ error: err.message });
  }
});

// ─── POST /api/generate — Generate lessons on a topic ───────────────────────

app.post('/api/generate', authMiddleware, async (req, res) => {
  try {
    const { topic, lessonCount = 5, durationMinutes = 30 } = req.body;
    if (!topic || topic.length < 3) {
      return res.status(400).json({ error: 'Topic required' });
    }

    const systemPrompt = `You are an expert medical educator. Create structured lessons on the requested topic.
Each lesson should be designed to take approximately ${durationMinutes} minutes when read aloud.
Return ONLY valid JSON in this exact format:
{
  "lessons": [
    {
      "title": "Lesson title",
      "sections": [
        { "heading": "Section heading", "text": "Detailed educational text..." }
      ]
    }
  ]
}`;

    const userMessage = `Create ${lessonCount} lessons on: ${topic}`;
    const raw = await callClaude(systemPrompt, userMessage, 8000);

    // Extract JSON from response
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    const parsed = jsonMatch ? JSON.parse(jsonMatch[0]) : { lessons: [] };

    res.json(parsed);
  } catch (err) {
    console.error('/api/generate error:', err);
    res.status(500).json({ error: err.message });
  }
});

// ─── POST /api/tts — Text-to-speech ─────────────────────────────────────────

const ALLOWED_VOICES = ['alloy', 'echo', 'fable', 'onyx', 'nova', 'shimmer'];

app.post('/api/tts', authMiddleware, async (req, res) => {
  try {
    let { text, voice = 'nova', speed = 1.0 } = req.body;

    if (!text || text.length < 2) {
      return res.status(400).json({ error: 'Text required' });
    }
    if (text.length > 4000) {
      return res.status(400).json({ error: 'Text exceeds 4000 character limit' });
    }
    if (!ALLOWED_VOICES.includes(voice)) voice = 'nova';
    if (speed < 0.25 || speed > 4.0) speed = 1.0;

    const response = await fetch('https://api.openai.com/v1/audio/speech', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'tts-1-hd',
        voice,
        input: text.trim(),
        response_format: 'mp3',
        speed,
      }),
    });

    if (!response.ok) {
      const err = await response.text();
      throw new Error(`OpenAI TTS error: ${response.status} — ${err}`);
    }

    const buffer = Buffer.from(await response.arrayBuffer());
    const base64 = buffer.toString('base64');

    res.json({ audio: base64, format: 'mp3' });
  } catch (err) {
    console.error('/api/tts error:', err);
    res.status(500).json({ error: err.message });
  }
});

// ─── Health check ───────────────────────────────────────────────────────────

app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ─── Start ──────────────────────────────────────────────────────────────────

app.listen(PORT, () => {
  console.log(`🎧 MedReader backend running on http://localhost:${PORT}`);
  console.log(`   Endpoints: /api/extract, /api/summarize, /api/generate, /api/tts`);
});
