/**
 * Domain Layer — Pure Use Cases & Metric Calculators
 * Zero DOM or storage side effects so all business rules stay testable and portable.
 */

import {
  Achievement,
  Category,
  CategoryStat,
  CompletionRecord,
  DailyPoint,
  Habit,
  HabitStoreState,
  JournalEntry,
  StatisticsCache,
} from '../models/entities';

export function formatDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseDateKey(dateKey: string): Date {
  const parts = typeof dateKey === 'string' ? dateKey.split('-').map(Number) : [];
  const y = parts[0];
  const m = parts[1];
  const d = parts[2];
  if (!Number.isFinite(y) || !Number.isFinite(m) || !Number.isFinite(d) || y < 1970) {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12, 0, 0, 0);
  }
  return new Date(y, m - 1, d, 12, 0, 0, 0);
}

export function getTodayKey(): string {
  return formatDateKey(new Date());
}

export function addDays(dateKey: string, delta: number): string {
  const dt = parseDateKey(dateKey);
  dt.setDate(dt.getDate() + delta);
  return formatDateKey(dt);
}

export function diffDays(startKey: string, endKey: string): number {
  const a = parseDateKey(startKey).getTime();
  const b = parseDateKey(endKey).getTime();
  return Math.round((b - a) / 86400000);
}

export function formatReadableDate(dateKey: string): string {
  const dt = parseDateKey(dateKey);
  return dt.toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });
}

export function formatShortDate(dateKey: string): string {
  const dt = parseDateKey(dateKey);
  return dt.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
}

export function formatMonthYear(year: number, monthIndex: number): string {
  return new Date(year, monthIndex, 1).toLocaleDateString(undefined, {
    month: 'long',
    year: 'numeric',
  });
}

export function formatScheduleLabel(habit: Habit): string {
  switch (habit.frequency) {
    case 'daily':
      return 'Every day';
    case 'weekdays':
      return 'Weekdays';
    case 'weekends':
      return 'Weekends';
    case 'custom': {
      const names = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      if (habit.customDays.length === 0) return 'Unscheduled';
      if (habit.customDays.length === 7) return 'Every day';
      return [...habit.customDays]
        .sort((a, b) => a - b)
        .map((d) => names[d])
        .join(', ');
    }
  }
}

export function isHabitScheduledForDate(habit: Habit, dateKey: string): boolean {
  if (habit.archived) return false;
  if (dateKey < habit.createdAt) return false;
  const day = parseDateKey(dateKey).getDay();
  switch (habit.frequency) {
    case 'daily':
      return true;
    case 'weekdays':
      return day >= 1 && day <= 5;
    case 'weekends':
      return day === 0 || day === 6;
    case 'custom':
      return habit.customDays.includes(day);
  }
}

export function getCompletionMap(
  completions: CompletionRecord[]
): Map<string, CompletionRecord> {
  const map = new Map<string, CompletionRecord>();
  for (const record of completions) {
    map.set(`${record.habitId}::${record.date}`, record);
  }
  return map;
}

export function getHabitCountForDate(
  completionMap: Map<string, CompletionRecord>,
  habitId: string,
  dateKey: string
): number {
  return completionMap.get(`${habitId}::${dateKey}`)?.count ?? 0;
}

export function isHabitCompletedOnDate(
  habit: Habit,
  completionMap: Map<string, CompletionRecord>,
  dateKey: string
): boolean {
  const count = getHabitCountForDate(completionMap, habit.id, dateKey);
  return count >= Math.max(1, habit.targetPerDay);
}

export function getDaySummary(
  habits: Habit[],
  completionMap: Map<string, CompletionRecord>,
  dateKey: string
): { scheduled: number; completed: number; rate: number; progressSum: number } {
  const scheduledHabits = habits.filter((h) => isHabitScheduledForDate(h, dateKey));
  if (scheduledHabits.length === 0) {
    return { scheduled: 0, completed: 0, rate: 0, progressSum: 0 };
  }
  let completed = 0;
  let progressSum = 0;
  for (const h of scheduledHabits) {
    const count = getHabitCountForDate(completionMap, h.id, dateKey);
    const ratio = Math.min(1, count / Math.max(1, h.targetPerDay));
    progressSum += ratio;
    if (ratio >= 1) completed += 1;
  }
  return {
    scheduled: scheduledHabits.length,
    completed,
    rate: Math.round((progressSum / scheduledHabits.length) * 100),
    progressSum,
  };
}

export function getHabitStreak(
  habit: Habit,
  completionMap: Map<string, CompletionRecord>,
  referenceDateKey: string = getTodayKey()
): { current: number; longest: number } {
  // Walk back up to 365 days from referenceDateKey for current streak
  let current = 0;
  let cursor = referenceDateKey;
  const maxLookback = Math.min(365, Math.max(1, diffDays(habit.createdAt, referenceDateKey) + 1));

  // If today is scheduled but not yet completed, allow streak to continue from yesterday
  const todayScheduled = isHabitScheduledForDate(habit, cursor);
  const todayDone = isHabitCompletedOnDate(habit, completionMap, cursor);
  if (todayScheduled && !todayDone) {
    cursor = addDays(cursor, -1);
  }

  for (let i = 0; i < maxLookback; i++) {
    if (cursor < habit.createdAt) break;
    if (isHabitScheduledForDate(habit, cursor)) {
      if (isHabitCompletedOnDate(habit, completionMap, cursor)) {
        current += 1;
      } else {
        break;
      }
    }
    cursor = addDays(cursor, -1);
  }

  // Forward scan from createdAt to referenceDateKey for longest streak
  let longest = 0;
  let running = 0;
  const totalSpan = Math.min(730, Math.max(0, diffDays(habit.createdAt, referenceDateKey)));
  for (let offset = 0; offset <= totalSpan; offset++) {
    const d = addDays(habit.createdAt, offset);
    if (!isHabitScheduledForDate(habit, d)) continue;
    if (isHabitCompletedOnDate(habit, completionMap, d)) {
      running += 1;
      if (running > longest) longest = running;
    } else {
      running = 0;
    }
  }

  return { current, longest };
}

export function getDailySeries(
  habits: Habit[],
  completionMap: Map<string, CompletionRecord>,
  days: number,
  endDateKey: string = getTodayKey()
): DailyPoint[] {
  const points: DailyPoint[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = addDays(endDateKey, -i);
    const summary = getDaySummary(habits, completionMap, d);
    const dt = parseDateKey(d);
    const label = dt.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    points.push({
      date: d,
      label,
      completed: summary.completed,
      scheduled: summary.scheduled,
      rate: summary.rate,
    });
  }
  return points;
}

export function getWeekdayConsistency(
  habits: Habit[],
  completionMap: Map<string, CompletionRecord>,
  days: number = 90,
  weekStartsOn: 0 | 1 = 1
): { dayLabel: string; rate: number; completed: number; scheduled: number }[] {
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const buckets = Array.from({ length: 7 }, () => ({ completed: 0, scheduled: 0 }));
  const today = getTodayKey();
  for (let i = 0; i < days; i++) {
    const d = addDays(today, -i);
    const summary = getDaySummary(habits, completionMap, d);
    const dow = parseDateKey(d).getDay();
    buckets[dow].completed += summary.completed;
    buckets[dow].scheduled += summary.scheduled;
  }
  const order = weekStartsOn === 1 ? [1, 2, 3, 4, 5, 6, 0] : [0, 1, 2, 3, 4, 5, 6];
  return order.map((idx) => {
    const b = buckets[idx];
    return {
      dayLabel: dayNames[idx],
      completed: b.completed,
      scheduled: b.scheduled,
      rate: b.scheduled > 0 ? Math.round((b.completed / b.scheduled) * 100) : 0,
    };
  });
}

export function computeStatisticsCache(
  habits: Habit[],
  categories: Category[],
  completions: CompletionRecord[],
  referenceDateKey: string = getTodayKey()
): StatisticsCache {
  const activeHabits = habits.filter((h) => !h.archived);
  const completionMap = getCompletionMap(completions);

  // Total full completions across all records
  let totalCompletions = 0;
  for (const r of completions) {
    const h = habits.find((item) => item.id === r.habitId);
    if (h && r.count >= Math.max(1, h.targetPerDay)) {
      totalCompletions += 1;
    }
  }

  const calcRangeRate = (numDays: number): number => {
    let sched = 0;
    let done = 0;
    for (let i = 0; i < numDays; i++) {
      const d = addDays(referenceDateKey, -i);
      const s = getDaySummary(activeHabits, completionMap, d);
      sched += s.scheduled;
      done += s.progressSum;
    }
    return sched > 0 ? Math.round((done / sched) * 100) : 0;
  };

  // All time span
  let earliest = referenceDateKey;
  for (const h of activeHabits) {
    if (h.createdAt < earliest) earliest = h.createdAt;
  }
  const allTimeDays = Math.min(365, Math.max(1, diffDays(earliest, referenceDateKey) + 1));

  // Global streak: consecutive days with >= 1 scheduled habit completed (or all scheduled >= 60%)
  const isStrongDay = (dateKey: string): boolean => {
    const s = getDaySummary(activeHabits, completionMap, dateKey);
    return s.scheduled > 0 && s.completed >= Math.ceil(s.scheduled * 0.5);
  };

  let currentGlobalStreak = 0;
  let cursor = referenceDateKey;
  if (!isStrongDay(cursor)) {
    cursor = addDays(cursor, -1);
  }
  for (let i = 0; i < allTimeDays; i++) {
    if (isStrongDay(cursor)) {
      currentGlobalStreak += 1;
      cursor = addDays(cursor, -1);
    } else {
      break;
    }
  }

  let longestGlobalStreak = 0;
  let running = 0;
  let perfectDays30d = 0;
  for (let offset = 0; offset < allTimeDays; offset++) {
    const d = addDays(earliest, offset);
    if (isStrongDay(d)) {
      running += 1;
      if (running > longestGlobalStreak) longestGlobalStreak = running;
    } else {
      running = 0;
    }
  }
  for (let i = 0; i < 30; i++) {
    const d = addDays(referenceDateKey, -i);
    const s = getDaySummary(activeHabits, completionMap, d);
    if (s.scheduled > 0 && s.completed === s.scheduled) {
      perfectDays30d += 1;
    }
  }

  // Category breakdown (last 30 days)
  const categoryBreakdown: CategoryStat[] = categories
    .map((cat) => {
      const catHabits = activeHabits.filter((h) => h.categoryId === cat.id);
      let sched = 0;
      let done = 0;
      for (let i = 0; i < 30; i++) {
        const d = addDays(referenceDateKey, -i);
        const s = getDaySummary(catHabits, completionMap, d);
        sched += s.scheduled;
        done += s.completed;
      }
      return {
        categoryId: cat.id,
        categoryName: cat.name,
        color: cat.color,
        completed: done,
        scheduled: sched,
        rate: sched > 0 ? Math.round((done / sched) * 100) : 0,
        habitCount: catHabits.length,
      };
    })
    .filter((stat) => stat.habitCount > 0)
    .sort((a, b) => b.rate - a.rate);

  return {
    lastComputedAt: new Date().toISOString(),
    totalCompletions,
    currentGlobalStreak,
    longestGlobalStreak,
    completionRate7d: calcRangeRate(7),
    completionRate30d: calcRangeRate(30),
    completionRate90d: calcRangeRate(90),
    completionRateAllTime: calcRangeRate(allTimeDays),
    perfectDays30d,
    categoryBreakdown,
  };
}

export function computeAchievements(
  habits: Habit[],
  completions: CompletionRecord[],
  journalEntries: JournalEntry[],
  stats: StatisticsCache
): Achievement[] {
  const activeCount = habits.filter((h) => !h.archived).length;
  const completionMap = getCompletionMap(completions);
  const maxHabitStreak = habits.reduce((best, h) => {
    const streak = getHabitStreak(h, completionMap).longest;
    return Math.max(best, streak);
  }, 0);

  const items: Array<{
    id: string;
    title: string;
    description: string;
    progress: number;
    target: number;
  }> = [
    {
      id: 'first-step',
      title: 'First Ritual',
      description: 'Complete your first scheduled habit check-in.',
      progress: Math.min(stats.totalCompletions, 1),
      target: 1,
    },
    {
      id: 'streak-7',
      title: 'One-Week Rhythm',
      description: 'Hold a 7-day consistency streak on any habit.',
      progress: Math.min(maxHabitStreak, 7),
      target: 7,
    },
    {
      id: 'streak-21',
      title: 'Built to Stay',
      description: 'Reach a 21-day streak on a single habit.',
      progress: Math.min(maxHabitStreak, 21),
      target: 21,
    },
    {
      id: 'completions-50',
      title: 'Fifty Check-Ins',
      description: 'Accumulate 50 completed habit entries.',
      progress: Math.min(stats.totalCompletions, 50),
      target: 50,
    },
    {
      id: 'completions-200',
      title: 'Steady Practice',
      description: 'Accumulate 200 completed habit entries.',
      progress: Math.min(stats.totalCompletions, 200),
      target: 200,
    },
    {
      id: 'journal-5',
      title: 'Reflective Mind',
      description: 'Write 5 daily journal reflections.',
      progress: Math.min(journalEntries.length, 5),
      target: 5,
    },
    {
      id: 'perfect-7',
      title: 'Full Circle',
      description: 'Complete every scheduled habit on 7 days in a month.',
      progress: Math.min(stats.perfectDays30d, 7),
      target: 7,
    },
    {
      id: 'habits-5',
      title: 'Balanced Routine',
      description: 'Maintain 5 or more active habits simultaneously.',
      progress: Math.min(activeCount, 5),
      target: 5,
    },
  ];

  return items.map((item) => {
    const unlocked = item.progress >= item.target;
    return {
      ...item,
      unlocked,
      unlockedLabel: unlocked ? 'Unlocked' : `${item.progress} / ${item.target}`,
    };
  });
}

export function validateBackupPayload(raw: unknown): raw is HabitStoreState {
  if (!raw || typeof raw !== 'object') return false;
  const obj = raw as Record<string, unknown>;
  if (!Array.isArray(obj.categories)) return false;
  if (!Array.isArray(obj.habits)) return false;
  if (!Array.isArray(obj.completions)) return false;
  if (!Array.isArray(obj.journalEntries)) return false;
  if (!obj.settings || typeof obj.settings !== 'object') return false;
  return true;
}

export function generateCsvExport(
  habits: Habit[],
  categories: Category[],
  completions: CompletionRecord[]
): string {
  const habitById = new Map(habits.map((h) => [h.id, h]));
  const catById = new Map(categories.map((c) => [c.id, c]));
  const escape = (val: string) => `"${val.replace(/"/g, '""')}"`;

  const rows = [
    ['Date', 'Habit', 'Category', 'Count', 'Target', 'Unit', 'Completed', 'Note'].join(','),
  ];

  const sorted = [...completions].sort((a, b) => a.date.localeCompare(b.date));
  for (const r of sorted) {
    const h = habitById.get(r.habitId);
    if (!h) continue;
    const cat = catById.get(h.categoryId)?.name ?? 'Uncategorized';
    const done = r.count >= Math.max(1, h.targetPerDay) ? 'Yes' : 'No';
    rows.push(
      [
        r.date,
        escape(h.title),
        escape(cat),
        String(r.count),
        String(h.targetPerDay),
        escape(h.unit),
        done,
        escape(r.note ?? ''),
      ].join(',')
    );
  }
  return rows.join('\n');
}
