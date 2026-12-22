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
    const mergedSettings = { ...DEFAULT_SETTINGS, ...parsed.settings };
    return {
      schemaVersion: SCHEMA_VERSION,
      categories: parsed.categories,
      habits: parsed.habits,
      completions: parsed.completions,
      journalEntries: parsed.journalEntries,
      settings: mergedSettings,
      statisticsCache: computeStatisticsCache(
        parsed.habits,
        parsed.categories,
        parsed.completions
      ),
    };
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
  const mergedSettings = { ...DEFAULT_SETTINGS, ...parsed.settings };
  return {
    schemaVersion: SCHEMA_VERSION,
    categories: parsed.categories,
    habits: parsed.habits,
    completions: parsed.completions,
    journalEntries: parsed.journalEntries,
    settings: mergedSettings,
    statisticsCache: computeStatisticsCache(
      parsed.habits,
      parsed.categories,
      parsed.completions
    ),
  };
}
