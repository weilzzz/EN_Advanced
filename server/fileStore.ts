import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import type {
  ApiUser,
  AppData,
  DailyLearningStats,
  LeaderboardEntry,
  PracticeAttempt,
  PracticeAttemptInput,
  RegisterUserInput,
  ReviewItem,
  TodaySummary,
  WordProgress,
} from './types.js';

const defaultDataPath = resolve(process.cwd(), 'storage', 'app-data.json');
const dataPath = process.env.LOCAL_DATA_FILE
  ? resolve(process.cwd(), process.env.LOCAL_DATA_FILE)
  : defaultDataPath;

const wordsTarget = 1800;

export const storageInfo = {
  dataPath,
  writePath: 'local-json-file',
};

const starterUsers: ApiUser[] = [
  { id: '00000000-0000-4000-8000-000000000001', displayName: 'Will', email: 'learner@example.com' },
  { id: '00000000-0000-4000-8000-000000000002', displayName: 'Lena', email: 'lena@example.com' },
  { id: '00000000-0000-4000-8000-000000000003', displayName: 'Victor', email: 'victor@example.com' },
  { id: '00000000-0000-4000-8000-000000000004', displayName: 'Mina', email: 'mina@example.com' },
];

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

function createInitialData(): AppData {
  const learningDate = todayKey();
  const now = new Date().toISOString();

  return {
    users: starterUsers,
    practiceAttempts: [],
    dailyLearningStats: [
      createStats(starterUsers[1].id, learningDate, 10, 88, 1, 920, 42, 1, now),
      createStats(starterUsers[2].id, learningDate, 9, 84, 2, 880, 38, 2, now),
      createStats(starterUsers[3].id, learningDate, 8, 82, 2, 840, 34, 3, now),
      createStats(starterUsers[0].id, learningDate, 10, 86, 3, 680, 28, 12, now),
    ],
    reviewItems: [
      {
        id: 'review-demo-1',
        userId: starterUsers[0].id,
        originalSentence: 'I very agree with you.',
        correctedSentence: 'I completely agree with you.',
        issueType: 'expression',
        dueDate: learningDate,
        completedAt: null,
        createdAt: now,
      },
      {
        id: 'review-demo-2',
        userId: starterUsers[0].id,
        originalSentence: 'My work is almost finish.',
        correctedSentence: 'My work is almost finished.',
        issueType: 'grammar',
        dueDate: learningDate,
        completedAt: null,
        createdAt: now,
      },
    ],
    wordProgress: [
      {
        userId: starterUsers[0].id,
        word: 'progress',
        familiarity: 2,
        lastPracticedAt: now,
        createdAt: now,
      },
    ],
  };
}

function createStats(
  userId: string,
  learningDate: string,
  wordsCompleted: number,
  pronunciationScore: number,
  reviewDue: number,
  score: number,
  minutes: number,
  rank: number,
  updatedAt: string,
): DailyLearningStats {
  return {
    userId,
    learningDate,
    wordsCompleted,
    wordsTarget,
    pronunciationScore,
    reviewDue,
    rank,
    score,
    minutes,
    updatedAt,
  };
}

async function ensureDataFile() {
  await mkdir(dirname(dataPath), { recursive: true });

  try {
    await readFile(dataPath, 'utf8');
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;

    if (code !== 'ENOENT') {
      throw error;
    }

    await writeData(createInitialData());
  }
}

export async function readData() {
  await ensureDataFile();
  const file = await readFile(dataPath, 'utf8');
  return JSON.parse(file) as AppData;
}

async function writeData(data: AppData) {
  await mkdir(dirname(dataPath), { recursive: true });
  await writeFile(dataPath, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
}

export async function updateData<T>(updater: (data: AppData) => T | Promise<T>) {
  const data = await readData();
  const result = await updater(data);
  await writeData(data);
  return result;
}

export async function upsertDemoUser(user: ApiUser) {
  return updateData((data) => {
    const existing = data.users.find((item) => item.email === user.email);

    if (existing) {
      existing.displayName = user.displayName;
      return existing;
    }

    data.users.push(user);
    return user;
  });
}

export async function findUserByEmail(email: string) {
  const data = await readData();
  const normalizedEmail = email.trim().toLowerCase();

  return data.users.find((user) => user.email.toLowerCase() === normalizedEmail) ?? null;
}

export async function createRegisteredUser(input: RegisterUserInput) {
  return updateData((data) => {
    const normalizedEmail = input.email.trim().toLowerCase();
    const existing = data.users.find((user) => user.email.toLowerCase() === normalizedEmail);

    if (existing) {
      return { user: existing, created: false };
    }

    const user: ApiUser = {
      id: input.id,
      displayName: input.displayName.trim(),
      email: normalizedEmail,
    };

    data.users.push(user);
    return { user, created: true };
  });
}

export async function getTodaySummary(userId: string) {
  const data = await readData();
  return findTodaySummary(data, userId);
}

export async function getLeaderboard() {
  const data = await readData();
  const today = todayKey();

  return data.dailyLearningStats
    .filter((stats) => stats.learningDate === today)
    .map<LeaderboardEntry>((stats) => ({
      name: data.users.find((user) => user.id === stats.userId)?.displayName ?? 'Learner',
      score: stats.score,
      minutes: stats.minutes,
    }))
    .sort((first, second) => second.score - first.score || second.minutes - first.minutes)
    .slice(0, 20);
}

export async function getReviewItems(userId: string) {
  const data = await readData();

  return data.reviewItems
    .filter((item) => item.userId === userId && !item.completedAt)
    .sort((first, second) => first.dueDate.localeCompare(second.dueDate) || first.createdAt.localeCompare(second.createdAt))
    .slice(0, 20);
}

export async function getWordProgress(userId: string) {
  const data = await readData();

  return data.wordProgress
    .filter((item) => item.userId === userId)
    .sort((first, second) => {
      const firstTime = first.lastPracticedAt ?? '';
      const secondTime = second.lastPracticedAt ?? '';
      return secondTime.localeCompare(firstTime) || first.word.localeCompare(second.word);
    })
    .slice(0, 100);
}

export async function getTodayReport(userId: string) {
  const data = await readData();
  const today = todayKey();
  const summary = findTodaySummary(data, userId);
  const completedAttempts = data.practiceAttempts.filter(
    (attempt) => attempt.userId === userId && attempt.createdAt.slice(0, 10) === today,
  ).length;
  const issueCounts = data.reviewItems
    .filter((item) => item.userId === userId)
    .reduce<Record<string, number>>((counts, item) => {
      counts[item.issueType] = (counts[item.issueType] ?? 0) + 1;
      return counts;
    }, {});

  return {
    summary,
    completedAttempts,
    topIssues: Object.entries(issueCounts)
      .map(([issueType, count]) => ({ issueType, count }))
      .sort((first, second) => second.count - first.count)
      .slice(0, 5),
  };
}

export async function createPracticeAttempt(
  input: PracticeAttemptInput,
  details: { id: string; points: number; minutes: number; pronunciationScore: number; wordsCompleted: number },
) {
  return updateData((data) => {
    const now = new Date().toISOString();
    const today = todayKey();
    const attempt: PracticeAttempt = {
      ...input,
      id: details.id,
      points: details.points,
      minutes: details.minutes,
      createdAt: now,
    };

    data.practiceAttempts.push(attempt);

    const stats = findOrCreateStats(data, input.userId, today, now);
    stats.wordsCompleted += details.wordsCompleted;
    stats.pronunciationScore = Math.max(stats.pronunciationScore, details.pronunciationScore);
    stats.score += details.points;
    stats.minutes += details.minutes;
    stats.updatedAt = now;

    if (input.mode === 'Word') {
      upsertWordProgress(data.wordProgress, input.userId, input.prompt.trim().toLowerCase(), now);
    }

    recalculateRanks(data, today);
    return attempt;
  });
}

function findTodaySummary(data: AppData, userId: string): TodaySummary {
  const stats = data.dailyLearningStats.find(
    (item) => item.userId === userId && item.learningDate === todayKey(),
  );

  if (!stats) {
    return {
      wordsCompleted: 0,
      wordsTarget,
      pronunciationScore: 0,
      reviewDue: data.reviewItems.filter((item) => item.userId === userId && !item.completedAt).length,
      rank: 0,
      score: 0,
      minutes: 0,
    };
  }

  return {
    wordsCompleted: stats.wordsCompleted,
    wordsTarget: stats.wordsTarget,
    pronunciationScore: stats.pronunciationScore,
    reviewDue: data.reviewItems.filter((item) => item.userId === userId && !item.completedAt).length,
    rank: stats.rank,
    score: stats.score,
    minutes: stats.minutes,
  };
}

function findOrCreateStats(data: AppData, userId: string, learningDate: string, now: string) {
  let stats = data.dailyLearningStats.find(
    (item) => item.userId === userId && item.learningDate === learningDate,
  );

  if (!stats) {
    stats = createStats(userId, learningDate, 0, 0, 0, 0, 0, 0, now);
    data.dailyLearningStats.push(stats);
  }

  return stats;
}

function upsertWordProgress(items: WordProgress[], userId: string, word: string, now: string) {
  const existing = items.find((item) => item.userId === userId && item.word === word);

  if (existing) {
    existing.familiarity = Math.min(existing.familiarity + 1, 5);
    existing.lastPracticedAt = now;
    return;
  }

  items.push({
    userId,
    word,
    familiarity: 1,
    lastPracticedAt: now,
    createdAt: now,
  });
}

function recalculateRanks(data: AppData, learningDate: string) {
  data.dailyLearningStats
    .filter((stats) => stats.learningDate === learningDate)
    .sort((first, second) => second.score - first.score || second.minutes - first.minutes)
    .forEach((stats, index) => {
      stats.rank = index + 1;
    });
}
