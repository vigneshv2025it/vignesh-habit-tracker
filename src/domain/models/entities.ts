/**
 * Domain Layer — Core Entities
 * Mirrors a normalized Room Database schema with 7 core tables:
 * Habits, Categories, Completion History, Journal Entries,
 * User Settings, Achievements, and Statistics Cache.
 */

export type ThemeMode = 'light' | 'dark' | 'system';

export type TimeOfDay = 'morning' | 'anytime' | 'evening';

export type FrequencyType = 'daily' | 'weekdays' | 'weekends' | 'custom';

export type MoodLevel = 1 | 2 | 3 | 4 | 5;

export type AppRoute =
  | 'dashboard'
  | 'habits'
  | 'calendar'
  | 'statistics'
  | 'journal'
  | 'settings';

export interface Category {
  id: string;
  name: string;
  color: string; // Hex color used strictly for subtle indicator/ring strokes
  sortOrder: number;
}

export interface Habit {
  id: string;
  title: string;
  description: string;
  categoryId: string;
  frequency: FrequencyType;
  customDays: number[]; // 0 = Sun, 1 = Mon ... 6 = Sat
  targetPerDay: number; // 1 for simple check-off, >1 for quantified (e.g. 8 glasses)
  unit: string; // e.g. 'session', 'glasses', 'minutes', 'pages'
  timeOfDay: TimeOfDay;
  reminderTime: string | null; // 'HH:MM' 24h or null
  color: string;
  createdAt: string; // 'YYYY-MM-DD'
  archived: boolean;
}

export interface CompletionRecord {
  id: string;
  habitId: string;
  date: string; // 'YYYY-MM-DD'
  count: number;
  note?: string;
  completedAt: string; // ISO timestamp
}

export interface JournalEntry {
  id: string;
  date: string; // 'YYYY-MM-DD'
  title: string;
  body: string;
  mood: MoodLevel;
  linkedHabitIds: string[];
  updatedAt: string; // ISO timestamp
}

export interface UserSettings {
  userName: string;
  theme: ThemeMode;
  weekStartsOn: 0 | 1; // 0 = Sun, 1 = Mon
  remindersEnabled: boolean;
  dailyDigestTime: string; // 'HH:MM'
  reduceMotion: boolean;
  compactMode: boolean;
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  progress: number;
  target: number;
  unlocked: boolean;
  unlockedLabel: string;
}

export interface CategoryStat {
  categoryId: string;
  categoryName: string;
  color: string;
  completed: number;
  scheduled: number;
  rate: number; // 0..100
  habitCount: number;
}

export interface DailyPoint {
  date: string;
  label: string;
  completed: number;
  scheduled: number;
  rate: number; // 0..100
}

export interface StatisticsCache {
  lastComputedAt: string;
  totalCompletions: number;
  currentGlobalStreak: number;
  longestGlobalStreak: number;
  completionRate7d: number;
  completionRate30d: number;
  completionRate90d: number;
  completionRateAllTime: number;
  perfectDays30d: number;
  categoryBreakdown: CategoryStat[];
}

export interface HabitStoreState {
  schemaVersion: number;
  categories: Category[];
  habits: Habit[];
  completions: CompletionRecord[];
  journalEntries: JournalEntry[];
  settings: UserSettings;
  statisticsCache: StatisticsCache;
}

export const MOOD_LABELS: Record<MoodLevel, string> = {
  1: 'Low',
  2: 'Tired',
  3: 'Steady',
  4: 'Good',
  5: 'Great',
};

export const TIME_OF_DAY_LABELS: Record<TimeOfDay, string> = {
  morning: 'Morning',
  anytime: 'Anytime',
  evening: 'Evening',
};

export const HABIT_ACCENT_PALETTE: { label: string; hex: string }[] = [
  { label: 'Teal', hex: '#0F766E' },
  { label: 'Slate Blue', hex: '#2563EB' },
  { label: 'Sage', hex: '#15803D' },
  { label: 'Amber', hex: '#B45309' },
  { label: 'Indigo', hex: '#4338CA' },
  { label: 'Plum', hex: '#7E22CE' },
  { label: 'Rose', hex: '#BE123C' },
  { label: 'Graphite', hex: '#475569' },
];
