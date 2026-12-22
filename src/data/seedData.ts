/**
 * Data Layer — Realistic Seed Data
 * Anchored dynamically to the user's current local date so the app feels immediately alive.
 */

import {
  Category,
  CompletionRecord,
  Habit,
  HabitStoreState,
  JournalEntry,
  UserSettings,
} from '../domain/models/entities';
import {
  addDays,
  computeStatisticsCache,
  getTodayKey,
  isHabitScheduledForDate,
} from '../domain/usecases/habitMetrics';

export const SCHEMA_VERSION = 1;

export const DEFAULT_SETTINGS: UserSettings = {
  userName: 'Alex Mercer',
  theme: 'system',
  weekStartsOn: 1,
  remindersEnabled: false,
  dailyDigestTime: '08:30',
  reduceMotion: false,
  compactMode: false,
};

function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function createSeedState(): HabitStoreState {
  const today = getTodayKey();
  const ninetyDaysAgo = addDays(today, -92);

  const categories: Category[] = [
    { id: 'cat-wellness', name: 'Health', color: '#0F766E', sortOrder: 0 },
    { id: 'cat-focus', name: 'Deep Work', color: '#2563EB', sortOrder: 1 },
    { id: 'cat-mind', name: 'Mindfulness', color: '#7E22CE', sortOrder: 2 },
    { id: 'cat-growth', name: 'Learning', color: '#B45309', sortOrder: 3 },
  ];

  const habits: Habit[] = [
    {
      id: 'hab-walk',
      title: 'Morning Sunlight Walk',
      description: '20 minutes outside before checking messages.',
      categoryId: 'cat-wellness',
      frequency: 'daily',
      customDays: [0, 1, 2, 3, 4, 5, 6],
      targetPerDay: 1,
      unit: 'walk',
      timeOfDay: 'morning',
      reminderTime: '07:15',
      color: '#0F766E',
      createdAt: ninetyDaysAgo,
      archived: false,
    },
    {
      id: 'hab-water',
      title: 'Hydration Goal',
      description: 'Drink clean water steadily across the day.',
      categoryId: 'cat-wellness',
      frequency: 'daily',
      customDays: [0, 1, 2, 3, 4, 5, 6],
      targetPerDay: 8,
      unit: 'glasses',
      timeOfDay: 'anytime',
      reminderTime: '11:00',
      color: '#0F766E',
      createdAt: ninetyDaysAgo,
      archived: false,
    },
    {
      id: 'hab-deep',
      title: 'Focused Deep Work',
      description: 'Uninterrupted creative block with notifications paused.',
      categoryId: 'cat-focus',
      frequency: 'weekdays',
      customDays: [1, 2, 3, 4, 5],
      targetPerDay: 2,
      unit: 'sessions',
      timeOfDay: 'morning',
      reminderTime: '09:00',
      color: '#2563EB',
      createdAt: ninetyDaysAgo,
      archived: false,
    },
    {
      id: 'hab-breath',
      title: 'Quiet Breathwork',
      description: '10 minutes of slow nasal breathing to reset attention.',
      categoryId: 'cat-mind',
      frequency: 'daily',
      customDays: [0, 1, 2, 3, 4, 5, 6],
      targetPerDay: 1,
      unit: 'session',
      timeOfDay: 'morning',
      reminderTime: '08:00',
      color: '#7E22CE',
      createdAt: addDays(today, -68),
      archived: false,
    },
    {
      id: 'hab-read',
      title: 'Evening Reading',
      description: 'Read non-fiction or essays on paper before sleep.',
      categoryId: 'cat-growth',
      frequency: 'daily',
      customDays: [0, 1, 2, 3, 4, 5, 6],
      targetPerDay: 30,
      unit: 'min',
      timeOfDay: 'evening',
      reminderTime: '21:15',
      color: '#B45309',
      createdAt: ninetyDaysAgo,
      archived: false,
    },
    {
      id: 'hab-strength',
      title: 'Mobility & Strength',
      description: 'Short bodyweight circuit and hip mobility stretch.',
      categoryId: 'cat-wellness',
      frequency: 'custom',
      customDays: [1, 3, 5, 6],
      targetPerDay: 1,
      unit: 'session',
      timeOfDay: 'anytime',
      reminderTime: '17:30',
      color: '#15803D',
      createdAt: addDays(today, -75),
      archived: false,
    },
    {
      id: 'hab-shutdown',
      title: 'Digital Sunset',
      description: 'Step away from laptops and social feeds one hour before bed.',
      categoryId: 'cat-mind',
      frequency: 'daily',
      customDays: [0, 1, 2, 3, 4, 5, 6],
      targetPerDay: 1,
      unit: 'check-in',
      timeOfDay: 'evening',
      reminderTime: '22:00',
      color: '#4338CA',
      createdAt: addDays(today, -50),
      archived: false,
    },
  ];

  // Deterministic seeded history so metrics feel authentic and consistent
  const rng = seededRandom(20261222);
  const completions: CompletionRecord[] = [];
  const baseRates: Record<string, number> = {
    'hab-walk': 0.86,
    'hab-water': 0.81,
    'hab-deep': 0.78,
    'hab-breath': 0.84,
    'hab-read': 0.74,
    'hab-strength': 0.76,
    'hab-shutdown': 0.69,
  };

  for (let offset = 92; offset >= 1; offset--) {
    const dateKey = addDays(today, -offset);
    for (const h of habits) {
      if (!isHabitScheduledForDate(h, dateKey)) continue;
      // Slightly higher consistency in recent 14 days for encouraging streaks
      const recencyBoost = offset <= 14 ? 0.14 : 0;
      const prob = Math.min(0.96, (baseRates[h.id] ?? 0.75) + recencyBoost);
      if (rng() < prob) {
        completions.push({
          id: `comp-${h.id}-${dateKey}`,
          habitId: h.id,
          date: dateKey,
          count: h.targetPerDay,
          completedAt: `${dateKey}T19:00:00.000Z`,
        });
      } else if (h.targetPerDay > 1 && rng() < 0.45) {
        const partial = Math.max(1, Math.floor(h.targetPerDay * (0.4 + rng() * 0.4)));
        completions.push({
          id: `comp-${h.id}-${dateKey}`,
          habitId: h.id,
          date: dateKey,
          count: partial,
          completedAt: `${dateKey}T18:00:00.000Z`,
        });
      }
    }
  }

  // Partial progress on today so user immediately gets satisfying check-offs remaining
  const todaySeed: { id: string; count: number }[] = [
    { id: 'hab-walk', count: 1 },
    { id: 'hab-breath', count: 1 },
    { id: 'hab-water', count: 5 },
    { id: 'hab-deep', count: 1 },
  ];
  for (const entry of todaySeed) {
    const h = habits.find((item) => item.id === entry.id);
    if (h && isHabitScheduledForDate(h, today)) {
      completions.push({
        id: `comp-${h.id}-${today}`,
        habitId: h.id,
        date: today,
        count: entry.count,
        completedAt: new Date().toISOString(),
      });
    }
  }

  const journalEntries: JournalEntry[] = [
    {
      id: 'jrnl-1',
      date: today,
      title: 'Calm start before the week picks up',
      body: 'Getting outside right after waking changed the tone of the entire morning. My attention stayed sharp through the first deep work block without reaching for coffee twice.\n\nFocus for the evening: finish two chapters of the architecture book and actually close the laptop by ten.',
      mood: 4,
      linkedHabitIds: ['hab-walk', 'hab-breath'],
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'jrnl-2',
      date: addDays(today, -1),
      title: 'Slow Sunday reset',
      body: 'Kept the pace unhurried. Spent time reorganizing notes and prepping the week ahead. Notice how much easier hydration feels when the ceramic bottle stays right beside the desk.',
      mood: 5,
      linkedHabitIds: ['hab-walk', 'hab-read', 'hab-water'],
      updatedAt: `${addDays(today, -1)}T21:30:00.000Z`,
    },
    {
      id: 'jrnl-3',
      date: addDays(today, -3),
      title: 'Midweek dip, kept the minimum alive',
      body: 'Energy ran a bit lower after back-to-back calls. Instead of skipping everything, I took a ten-minute walk and paused for five quiet breaths. Keeping the streak gentle rather than rigid makes it sustainable.',
      mood: 3,
      linkedHabitIds: ['hab-breath', 'hab-deep'],
      updatedAt: `${addDays(today, -3)}T20:15:00.000Z`,
    },
    {
      id: 'jrnl-4',
      date: addDays(today, -6),
      title: 'Clearer evenings without scrolling',
      body: 'Four nights in a row of digital sunset. Sleep came faster and mornings felt noticeably lighter. Reading on paper before bed has become the anchor I look forward to most.',
      mood: 4,
      linkedHabitIds: ['hab-read', 'hab-shutdown'],
      updatedAt: `${addDays(today, -6)}T22:05:00.000Z`,
    },
  ];

  const statisticsCache = computeStatisticsCache(habits, categories, completions, today);

  return {
    schemaVersion: SCHEMA_VERSION,
    categories,
    habits,
    completions,
    journalEntries,
    settings: DEFAULT_SETTINGS,
    statisticsCache,
  };
}

export function createEmptyState(): HabitStoreState {
  const categories: Category[] = [
    { id: 'cat-wellness', name: 'Health', color: '#0F766E', sortOrder: 0 },
    { id: 'cat-focus', name: 'Deep Work', color: '#2563EB', sortOrder: 1 },
    { id: 'cat-mind', name: 'Mindfulness', color: '#7E22CE', sortOrder: 2 },
    { id: 'cat-growth', name: 'Learning', color: '#B45309', sortOrder: 3 },
  ];
  return {
    schemaVersion: SCHEMA_VERSION,
    categories,
    habits: [],
    completions: [],
    journalEntries: [],
    settings: DEFAULT_SETTINGS,
    statisticsCache: computeStatisticsCache([], categories, []),
  };
}
