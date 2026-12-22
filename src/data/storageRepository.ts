/**
 * Data Layer — Local Storage Repository
 * Persists all 7 entities atomically in browser localStorage with JSON/CSV backup & restore.
 */

import { HabitStoreState } from '../domain/models/entities';
import {
  computeStatisticsCache,
  generateCsvExport,
  validateBackupPayload,
} from '../domain/usecases/habitMetrics';
import { createSeedState, DEFAULT_SETTINGS, SCHEMA_VERSION } from './seedData';

const STORAGE_KEY = 'cadence_habit_tracker_v1';

function normalizeState(parsed: HabitStoreState): HabitStoreState {
  const mergedSettings = { ...DEFAULT_SETTINGS, ...parsed.settings };
  const validCategories = parsed.categories.filter(
    (c) => c && typeof c.id === 'string' && typeof c.name === 'string'
  );
  const categories =
    validCategories.length > 0 ? validCategories : createSeedState().categories;
  const fallbackCategoryId = categories[0].id;
  const habits = parsed.habits
    .filter((h) => h && typeof h.id === 'string' && typeof h.title === 'string')
    .map((h) => ({
      ...h,
      description: typeof h.description === 'string' ? h.description : '',
      categoryId: categories.some((c) => c.id === h.categoryId)
        ? h.categoryId
        : fallbackCategoryId,
      customDays: Array.isArray(h.customDays) ? h.customDays : [0, 1, 2, 3, 4, 5, 6],
      targetPerDay: Math.max(1, Number(h.targetPerDay) || 1),
      unit: typeof h.unit === 'string' && h.unit.trim() ? h.unit : 'session',
      reminderTime: typeof h.reminderTime === 'string' ? h.reminderTime : null,
      archived: Boolean(h.archived),
    }));
  const completions = parsed.completions.filter(
    (r) =>
      r &&
      typeof r.habitId === 'string' &&
      typeof r.date === 'string' &&
      Number.isFinite(Number(r.count))
  );
  const journalEntries = parsed.journalEntries
    .filter((j) => j && typeof j.id === 'string' && typeof j.date === 'string')
    .map((j) => ({
      ...j,
      title: typeof j.title === 'string' ? j.title : 'Untitled reflection',
      body: typeof j.body === 'string' ? j.body : '',
      linkedHabitIds: Array.isArray(j.linkedHabitIds) ? j.linkedHabitIds : [],
    }));
  return {
    schemaVersion: SCHEMA_VERSION,
    categories,
    habits,
    completions,
    journalEntries,
    settings: mergedSettings,
    statisticsCache: computeStatisticsCache(habits, categories, completions),
  };
}

export function loadStoreState(): HabitStoreState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seed = createSeedState();
      saveStoreState(seed);
      return seed;
    }
    const parsed = JSON.parse(raw);
    if (!validateBackupPayload(parsed)) {
      const seed = createSeedState();
      saveStoreState(seed);
      return seed;
    }
    return normalizeState(parsed);
  } catch {
    return createSeedState();
  }
}

export function saveStoreState(state: HabitStoreState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Gracefully ignore storage quota errors
  }
}

function triggerDownload(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportJsonBackup(state: HabitStoreState): void {
  const stamp = new Date().toISOString().slice(0, 10);
  const payload = JSON.stringify(
    {
      ...state,
      exportedAt: new Date().toISOString(),
      app: 'Cadence Habit Tracker',
    },
    null,
    2
  );
  triggerDownload(`cadence-backup-${stamp}.json`, payload, 'application/json');
}

export function exportCsvHistory(state: HabitStoreState): void {
  const stamp = new Date().toISOString().slice(0, 10);
  const csv = generateCsvExport(state.habits, state.categories, state.completions);
  triggerDownload(`cadence-history-${stamp}.csv`, csv, 'text/csv;charset=utf-8;');
}

export async function parseImportFile(file: File): Promise<HabitStoreState> {
  const text = await file.text();
  const parsed = JSON.parse(text);
  if (!validateBackupPayload(parsed)) {
    throw new Error('This file is not a valid Cadence backup JSON.');
  }
  return normalizeState(parsed);
}
