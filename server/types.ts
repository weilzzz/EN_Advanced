export type ApiUser = {
  id: string;
  displayName: string;
  email: string;
};

export type RegisterUserInput = {
  id: string;
  displayName: string;
  email: string;
};

export type PracticeMode = 'Speak' | 'Repeat' | 'Word';

export type PracticeAttemptInput = {
  userId: string;
  mode: PracticeMode;
  prompt: string;
  transcript?: string;
  durationSeconds?: number;
  pronunciationScore?: number;
  vocabularyScore?: number;
};

export type PracticeAttempt = PracticeAttemptInput & {
  id: string;
  createdAt: string;
  points: number;
  minutes: number;
};

export type TodaySummary = {
  wordsCompleted: number;
  wordsTarget: number;
  pronunciationScore: number;
  reviewDue: number;
  rank: number;
  score: number;
  minutes: number;
};

export type LeaderboardEntry = {
  name: string;
  score: number;
  minutes: number;
};

export type ReviewItem = {
  id: string;
  userId: string;
  originalSentence: string;
  correctedSentence: string | null;
  issueType: string;
  dueDate: string;
  completedAt: string | null;
  createdAt: string;
};

export type WordProgress = {
  userId: string;
  word: string;
  familiarity: number;
  lastPracticedAt: string | null;
  createdAt: string;
};

export type DailyLearningStats = TodaySummary & {
  userId: string;
  learningDate: string;
  updatedAt: string;
};

export type AppData = {
  users: ApiUser[];
  practiceAttempts: PracticeAttempt[];
  dailyLearningStats: DailyLearningStats[];
  reviewItems: ReviewItem[];
  wordProgress: WordProgress[];
};
