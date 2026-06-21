import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { randomUUID } from 'node:crypto';
import {
  createRegisteredUser,
  createPracticeAttempt,
  findUserByEmail,
  getLeaderboard,
  getReviewItems,
  getTodayReport,
  getTodaySummary,
  getWordProgress,
  storageInfo,
  upsertDemoUser,
} from './fileStore.js';
import type { ApiUser, PracticeAttemptInput } from './types.js';

const port = Number(process.env.API_PORT ?? 8787);
const allowedOrigin = process.env.APP_ORIGIN ?? 'http://127.0.0.1:5173';

const demoUser: ApiUser = {
  id: '00000000-0000-4000-8000-000000000001',
  displayName: 'Will',
  email: 'learner@example.com',
};

function setCors(res: ServerResponse) {
  res.setHeader('Access-Control-Allow-Origin', allowedOrigin);
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

function sendJson(res: ServerResponse, status: number, data: unknown) {
  setCors(res);
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(data));
}

async function readJson<T>(req: IncomingMessage): Promise<T> {
  const chunks: Buffer[] = [];

  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }

  const body = Buffer.concat(chunks).toString('utf8');
  return body ? (JSON.parse(body) as T) : ({} as T);
}

function isPracticeMode(value: unknown): value is PracticeAttemptInput['mode'] {
  return value === 'Speak' || value === 'Repeat' || value === 'Word';
}

function validateAttempt(input: PracticeAttemptInput) {
  if (!input.userId || typeof input.userId !== 'string') return 'Missing userId.';
  if (!isPracticeMode(input.mode)) return 'mode must be Speak, Repeat, or Word.';
  if (!input.prompt || typeof input.prompt !== 'string') return 'Missing prompt.';
  if (input.durationSeconds !== undefined && input.durationSeconds < 0) {
    return 'durationSeconds must be zero or greater.';
  }
  if (input.pronunciationScore !== undefined && (input.pronunciationScore < 0 || input.pronunciationScore > 100)) {
    return 'pronunciationScore must be between 0 and 100.';
  }
  if (input.vocabularyScore !== undefined && (input.vocabularyScore < 0 || input.vocabularyScore > 100)) {
    return 'vocabularyScore must be between 0 and 100.';
  }
  return null;
}

function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function readStringField(input: Record<string, unknown>, field: string) {
  const value = input[field];
  return typeof value === 'string' ? value.trim() : '';
}

function calculatePracticePoints(input: PracticeAttemptInput) {
  const durationPoints = Math.min(Math.ceil((input.durationSeconds ?? 0) / 30), 20);
  const pronunciationPoints = Math.round((input.pronunciationScore ?? 0) / 5);
  const vocabularyPoints = Math.round((input.vocabularyScore ?? 0) / 10);
  const modeBonus = input.mode === 'Word' ? 4 : 8;

  return durationPoints + pronunciationPoints + vocabularyPoints + modeBonus;
}

function calculatePracticeMinutes(input: PracticeAttemptInput) {
  return Math.max(1, Math.ceil((input.durationSeconds ?? 60) / 60));
}

function calculatePronunciationScore(input: PracticeAttemptInput) {
  return input.pronunciationScore ?? (input.mode === 'Word' ? 0 : 75);
}

async function route(req: IncomingMessage, res: ServerResponse) {
  const url = new URL(req.url ?? '/', `http://${req.headers.host ?? '127.0.0.1'}`);

  if (req.method === 'OPTIONS') {
    setCors(res);
    res.writeHead(204);
    res.end();
    return;
  }

  if (req.method === 'GET' && url.pathname === '/api/health') {
    sendJson(res, 200, {
      ok: true,
      storage: storageInfo.writePath,
      dataPath: storageInfo.dataPath,
    });
    return;
  }

  if (req.method === 'POST' && url.pathname === '/api/demo-login') {
    const user = await upsertDemoUser(demoUser);
    sendJson(res, 200, { user, persisted: true });
    return;
  }

  if (req.method === 'POST' && url.pathname === '/api/login') {
    let input: Record<string, unknown>;

    try {
      input = await readJson<Record<string, unknown>>(req);
    } catch {
      sendJson(res, 400, { error: 'Invalid JSON body.' });
      return;
    }

    const email = readStringField(input, 'email');

    if (!isValidEmail(email)) {
      sendJson(res, 400, { error: '请输入有效的邮箱地址。' });
      return;
    }

    const user = await findUserByEmail(email);

    if (!user) {
      sendJson(res, 404, { error: '没有找到这个邮箱，请先注册。' });
      return;
    }

    sendJson(res, 200, { user });
    return;
  }

  if (req.method === 'POST' && url.pathname === '/api/register') {
    let input: Record<string, unknown>;

    try {
      input = await readJson<Record<string, unknown>>(req);
    } catch {
      sendJson(res, 400, { error: 'Invalid JSON body.' });
      return;
    }

    const displayName = readStringField(input, 'displayName');
    const email = readStringField(input, 'email');

    if (!displayName) {
      sendJson(res, 400, { error: '请输入昵称。' });
      return;
    }

    if (!isValidEmail(email)) {
      sendJson(res, 400, { error: '请输入有效的邮箱地址。' });
      return;
    }

    const result = await createRegisteredUser({
      id: randomUUID(),
      displayName,
      email,
    });

    if (!result.created) {
      sendJson(res, 409, { error: '这个邮箱已经注册，请直接登录。' });
      return;
    }

    sendJson(res, 201, { user: result.user });
    return;
  }

  if (req.method === 'GET' && url.pathname === '/api/today') {
    const userId = url.searchParams.get('userId') ?? demoUser.id;
    const summary = await getTodaySummary(userId);
    sendJson(res, 200, summary);
    return;
  }

  if (req.method === 'GET' && url.pathname === '/api/leaderboard') {
    const leaderboard = await getLeaderboard();
    sendJson(res, 200, leaderboard);
    return;
  }

  if (req.method === 'GET' && url.pathname === '/api/review-items') {
    const userId = url.searchParams.get('userId') ?? demoUser.id;
    const items = await getReviewItems(userId);
    sendJson(res, 200, items);
    return;
  }

  if (req.method === 'GET' && url.pathname === '/api/word-progress') {
    const userId = url.searchParams.get('userId') ?? demoUser.id;
    const words = await getWordProgress(userId);
    sendJson(res, 200, words);
    return;
  }

  if (req.method === 'GET' && url.pathname === '/api/reports/today') {
    const userId = url.searchParams.get('userId') ?? demoUser.id;
    const report = await getTodayReport(userId);
    sendJson(res, 200, report);
    return;
  }

  if (req.method === 'POST' && url.pathname === '/api/practice-attempts') {
    let input: PracticeAttemptInput;

    try {
      input = await readJson<PracticeAttemptInput>(req);
    } catch {
      sendJson(res, 400, { error: 'Invalid JSON body.' });
      return;
    }

    const error = validateAttempt(input);

    if (error) {
      sendJson(res, 400, { error });
      return;
    }

    const attemptId = randomUUID();
    const points = calculatePracticePoints(input);
    const minutes = calculatePracticeMinutes(input);
    const pronunciationScore = calculatePronunciationScore(input);
    const wordsCompleted = input.mode === 'Word' ? 1 : 0;

    const created = await createPracticeAttempt(input, {
      id: attemptId,
      points,
      minutes,
      pronunciationScore,
      wordsCompleted,
    });

    sendJson(res, 201, { id: created.id, points, minutes });
    return;
  }

  sendJson(res, 404, { error: 'Not found.' });
}

const server = createServer((req, res) => {
  route(req, res).catch((error: unknown) => {
    const message = error instanceof Error ? error.message : 'Unknown API error.';
    sendJson(res, 500, { error: message });
  });
});

server.listen(port, '127.0.0.1', () => {
  console.log(`API server listening on http://127.0.0.1:${port}`);
});

process.on('SIGINT', () => {
  server.close(() => process.exit(0));
});
