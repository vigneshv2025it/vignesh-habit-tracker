/**
 * Presentation Layer — State Store Hook (ViewModel + StateFlow equivalent)
 * Centralizes mutations, atomic statistics cache recomputation, theme application,
 * local notification scheduling, and undo toast management.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Category,
  CompletionRecord,
  Habit,
  HabitStoreState,
  JournalEntry,
  MoodLevel,
  UserSettings,
} from '../../domain/models/entities';
import {
  computeAchievements,
  computeStatisticsCache,
  getCompletionMap,
  getTodayKey,
  isHabitScheduledForDate,
} from '../../domain/usecases/habitMetrics';
import { createEmptyState, createSeedState } from '../../data/seedData';
import {
  exportCsvHistory,
  exportJsonBackup,
  loadStoreState,
  parseImportFile,
  saveStoreState,
} from '../../data/storageRepository';

export interface ToastMessage {
  id: string;
  message: string;
  undo?: () => void;
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function useHabitStore() {
  const [state, setState] = useState<HabitStoreState>(() => loadStoreState());
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const lastReminderMinuteRef = useRef<string>('');

  // Persist atomically whenever state updates
  useEffect(() => {
    saveStoreState(state);
  }, [state]);

  // Cleanup active toast timeout on unmount
  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // Apply Light / Dark / System theme & reduced motion cleanly on <html>
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('reduce-motion', state.settings.reduceMotion);

    const hasMatchMedia = typeof window !== 'undefined' && typeof window.matchMedia === 'function';
    const mediaQuery = hasMatchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

    const applyTheme = () => {
      const shouldBeDark =
        state.settings.theme === 'dark' ||
        (state.settings.theme === 'system' && Boolean(mediaQuery?.matches));
      root.classList.toggle('dark', shouldBeDark);
    };

    applyTheme();
    if (!mediaQuery) return;
    if (typeof mediaQuery.addEventListener === 'function') {
      mediaQuery.addEventListener('change', applyTheme);
      return () => mediaQuery.removeEventListener('change', applyTheme);
    }
    return undefined;
  }, [state.settings.theme, state.settings.reduceMotion]);

  // Optional browser notification checker for scheduled habit reminders & daily digest
  useEffect(() => {
    if (!state.settings.remindersEnabled) return;
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    if (Notification.permission !== 'granted') return;

    const checkReminders = () => {
      const now = new Date();
      const hh = String(now.getHours()).padStart(2, '0');
      const mm = String(now.getMinutes()).padStart(2, '0');
      const hhmm = `${hh}:${mm}`;
      if (lastReminderMinuteRef.current === hhmm) return;
      lastReminderMinuteRef.current = hhmm;

      const todayKey = getTodayKey();
      const dueHabits = state.habits.filter(
        (h) =>
          !h.archived &&
          h.reminderTime === hhmm &&
          isHabitScheduledForDate(h, todayKey)
      );
      for (const h of dueHabits) {
        try {
          new Notification(`Cadence — ${h.title}`, {
            body: h.description || 'Scheduled check-in reminder.',
          });
        } catch {
          // Notification construction may be restricted in sandboxed contexts
        }
      }

      if (state.settings.dailyDigestTime === hhmm) {
        try {
          new Notification('Cadence — Daily Check-In', {
            body: 'Take a quiet moment to review today’s habits and journal.',
          });
        } catch {
          // Ignore sandbox restriction
        }
      }
    };

    const id = window.setInterval(checkReminders, 30000);
    return () => window.clearInterval(id);
  }, [
    state.settings.remindersEnabled,
    state.settings.dailyDigestTime,
    state.habits,
  ]);

  const showToast = useCallback((message: string, undo?: () => void) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ id: makeId('toast'), message, undo });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 4000);
  }, []);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToast(null);
  }, []);

  const commitState = useCallback(
    (updater: (prev: HabitStoreState) => HabitStoreState) => {
      setState((prev) => {
        const next = updater(prev);
        if (next === prev) return prev;
        return {
          ...next,
          statisticsCache: computeStatisticsCache(
            next.habits,
            next.categories,
            next.completions
          ),
        };
      });
    },
    []
  );

  // Derived selectors
  const completionMap = useMemo(
    () => getCompletionMap(state.completions),
    [state.completions]
  );

  const achievements = useMemo(
    () =>
      computeAchievements(
        state.habits,
        state.completions,
        state.journalEntries,
        state.statisticsCache
      ),
    [state.habits, state.completions, state.journalEntries, state.statisticsCache]
  );

  // Habit CRUD
  const addHabit = useCallback(
    (input: Omit<Habit, 'id' | 'createdAt' | 'archived'>) => {
      const habit: Habit = {
        ...input,
        id: makeId('hab'),
        createdAt: getTodayKey(),
        archived: false,
      };
      commitState((prev) => ({ ...prev, habits: [...prev.habits, habit] }));
      showToast(`Created "${habit.title}"`);
      return habit;
    },
    [commitState, showToast]
  );

  const updateHabit = useCallback(
    (habitId: string, patch: Partial<Omit<Habit, 'id' | 'createdAt'>>) => {
      commitState((prev) => ({
        ...prev,
        habits: prev.habits.map((h) => (h.id === habitId ? { ...h, ...patch } : h)),
      }));
      showToast('Habit updated');
    },
    [commitState, showToast]
  );

  const toggleArchiveHabit = useCallback(
    (habitId: string) => {
      const target = state.habits.find((h) => h.id === habitId);
      if (!target) return;
      const nextArchived = !target.archived;
      commitState((prev) => ({
        ...prev,
        habits: prev.habits.map((h) =>
          h.id === habitId ? { ...h, archived: nextArchived } : h
        ),
      }));
      showToast(
        nextArchived ? `Archived "${target.title}"` : `Restored "${target.title}"`,
        () => {
          commitState((prev) => ({
            ...prev,
            habits: prev.habits.map((h) =>
              h.id === habitId ? { ...h, archived: !nextArchived } : h
            ),
          }));
        }
      );
    },
    [state.habits, commitState, showToast]
  );

  const deleteHabit = useCallback(
    (habitId: string) => {
      const snapshotHabit = state.habits.find((h) => h.id === habitId);
      if (!snapshotHabit) return;
      const snapshotCompletions = state.completions.filter((c) => c.habitId === habitId);
      commitState((prev) => ({
        ...prev,
        habits: prev.habits.filter((h) => h.id !== habitId),
        completions: prev.completions.filter((c) => c.habitId !== habitId),
      }));
      showToast(`Deleted "${snapshotHabit.title}"`, () => {
        commitState((prev) => {
          const exists = prev.habits.some((h) => h.id === snapshotHabit.id);
          const existingCompIds = new Set(prev.completions.map((c) => c.id));
          return {
            ...prev,
            habits: exists ? prev.habits : [...prev.habits, snapshotHabit],
            completions: [
              ...prev.completions,
              ...snapshotCompletions.filter((c) => !existingCompIds.has(c.id)),
            ],
          };
        });
      });
    },
    [state.habits, state.completions, commitState, showToast]
  );

  // Completion mutations (functional updates prevent stale closures on rapid taps)
  const setHabitCount = useCallback(
    (habitId: string, dateKey: string, count: number, note?: string) => {
      const safeCount = Math.max(0, count);
      commitState((prev) => {
        const existingIdx = prev.completions.findIndex(
          (c) => c.habitId === habitId && c.date === dateKey
        );
        if (safeCount === 0) {
          if (existingIdx === -1) return prev;
          return {
            ...prev,
            completions: prev.completions.filter((_, i) => i !== existingIdx),
          };
        }
        const record: CompletionRecord = {
          id:
            existingIdx >= 0
              ? prev.completions[existingIdx].id
              : `comp-${habitId}-${dateKey}`,
          habitId,
          date: dateKey,
          count: safeCount,
          note: note ?? (existingIdx >= 0 ? prev.completions[existingIdx].note : undefined),
          completedAt: new Date().toISOString(),
        };
        if (existingIdx === -1) {
          return { ...prev, completions: [...prev.completions, record] };
        }
        const next = [...prev.completions];
        next[existingIdx] = record;
        return { ...prev, completions: next };
      });
    },
    [commitState]
  );

  const toggleHabitCompletion = useCallback(
    (habitId: string, dateKey: string) => {
      commitState((prev) => {
        const habit = prev.habits.find((h) => h.id === habitId);
        if (!habit) return prev;
        const existingIdx = prev.completions.findIndex(
          (c) => c.habitId === habitId && c.date === dateKey
        );
        const current = existingIdx >= 0 ? prev.completions[existingIdx].count : 0;
        const nextCount = current >= habit.targetPerDay ? 0 : habit.targetPerDay;
        if (nextCount === 0) {
          if (existingIdx === -1) return prev;
          return {
            ...prev,
            completions: prev.completions.filter((_, i) => i !== existingIdx),
          };
        }
        const record: CompletionRecord = {
          id:
            existingIdx >= 0
              ? prev.completions[existingIdx].id
              : `comp-${habitId}-${dateKey}`,
          habitId,
          date: dateKey,
          count: nextCount,
          note: existingIdx >= 0 ? prev.completions[existingIdx].note : undefined,
          completedAt: new Date().toISOString(),
        };
        if (existingIdx === -1) {
          return { ...prev, completions: [...prev.completions, record] };
        }
        const next = [...prev.completions];
        next[existingIdx] = record;
        return { ...prev, completions: next };
      });
    },
    [commitState]
  );

  const incrementHabitCount = useCallback(
    (habitId: string, dateKey: string, delta: number) => {
      commitState((prev) => {
        const habit = prev.habits.find((h) => h.id === habitId);
        if (!habit) return prev;
        const existingIdx = prev.completions.findIndex(
          (c) => c.habitId === habitId && c.date === dateKey
        );
        const current = existingIdx >= 0 ? prev.completions[existingIdx].count : 0;
        const maxVal = Math.max(habit.targetPerDay * 3, habit.targetPerDay + 10);
        const nextCount = Math.max(0, Math.min(maxVal, current + delta));
        if (nextCount === current) return prev;
        if (nextCount === 0) {
          if (existingIdx === -1) return prev;
          return {
            ...prev,
            completions: prev.completions.filter((_, i) => i !== existingIdx),
          };
        }
        const record: CompletionRecord = {
          id:
            existingIdx >= 0
              ? prev.completions[existingIdx].id
              : `comp-${habitId}-${dateKey}`,
          habitId,
          date: dateKey,
          count: nextCount,
          note: existingIdx >= 0 ? prev.completions[existingIdx].note : undefined,
          completedAt: new Date().toISOString(),
        };
        if (existingIdx === -1) {
          return { ...prev, completions: [...prev.completions, record] };
        }
        const next = [...prev.completions];
        next[existingIdx] = record;
        return { ...prev, completions: next };
      });
    },
    [commitState]
  );

  // Category CRUD
  const addCategory = useCallback(
    (name: string, color: string) => {
      const trimmed = name.trim();
      if (!trimmed) return;
      const category: Category = {
        id: makeId('cat'),
        name: trimmed,
        color,
        sortOrder: state.categories.length,
      };
      commitState((prev) => ({
        ...prev,
        categories: [...prev.categories, category],
      }));
      showToast(`Added category "${trimmed}"`);
    },
    [state.categories.length, commitState, showToast]
  );

  const deleteCategory = useCallback(
    (categoryId: string) => {
      if (state.categories.length <= 1) {
        showToast('At least one category is required');
        return;
      }
      const fallback = state.categories.find((c) => c.id !== categoryId);
      if (!fallback) return;
      commitState((prev) => ({
        ...prev,
        categories: prev.categories.filter((c) => c.id !== categoryId),
        habits: prev.habits.map((h) =>
          h.categoryId === categoryId ? { ...h, categoryId: fallback.id } : h
        ),
      }));
      showToast(`Removed category; moved habits to ${fallback.name}`);
    },
    [state.categories, commitState, showToast]
  );

  // Journal CRUD
  const upsertJournalEntry = useCallback(
    (input: {
      id?: string;
      date: string;
      title: string;
      body: string;
      mood: MoodLevel;
      linkedHabitIds: string[];
    }): JournalEntry => {
      const entryId = input.id ?? makeId('jrnl');
      const entry: JournalEntry = {
        id: entryId,
        date: input.date,
        title: input.title.trim() || 'Untitled reflection',
        body: input.body,
        mood: input.mood,
        linkedHabitIds: input.linkedHabitIds,
        updatedAt: new Date().toISOString(),
      };
      commitState((prev) => {
        const exists = prev.journalEntries.some((j) => j.id === entryId);
        return {
          ...prev,
          journalEntries: exists
            ? prev.journalEntries.map((j) => (j.id === entryId ? entry : j))
            : [entry, ...prev.journalEntries],
        };
      });
      return entry;
    },
    [commitState]
  );

  const deleteJournalEntry = useCallback(
    (entryId: string) => {
      const snapshot = state.journalEntries.find((e) => e.id === entryId);
      if (!snapshot) return;
      commitState((prev) => ({
        ...prev,
        journalEntries: prev.journalEntries.filter((e) => e.id !== entryId),
      }));
      showToast('Journal entry deleted', () => {
        commitState((prev) => ({
          ...prev,
          journalEntries: [snapshot, ...prev.journalEntries],
        }));
      });
    },
    [state.journalEntries, commitState, showToast]
  );

  // Settings
  const updateSettings = useCallback(
    (patch: Partial<UserSettings>) => {
      commitState((prev) => ({
        ...prev,
        settings: { ...prev.settings, ...patch },
      }));
    },
    [commitState]
  );

  // Backup & Data management
  const handleExportJson = useCallback(() => {
    exportJsonBackup(state);
    showToast('Backup JSON exported');
  }, [state, showToast]);

  const handleExportCsv = useCallback(() => {
    exportCsvHistory(state);
    showToast('Completion history exported as CSV');
  }, [state, showToast]);

  const handleImportJson = useCallback(
    async (file: File) => {
      const imported = await parseImportFile(file);
      setState(imported);
      showToast(
        `Restored ${imported.habits.length} habits and ${imported.completions.length} records`
      );
      return imported;
    },
    [showToast]
  );

  const resetToSampleData = useCallback(() => {
    setState(createSeedState());
    showToast('Sample routine loaded');
  }, [showToast]);

  const clearAllData = useCallback(() => {
    setState(createEmptyState());
    showToast('All local data cleared');
  }, [showToast]);

  return {
    state,
    completionMap,
    achievements,
    toast,
    dismissToast,
    showToast,
    addHabit,
    updateHabit,
    toggleArchiveHabit,
    deleteHabit,
    setHabitCount,
    toggleHabitCompletion,
    incrementHabitCount,
    addCategory,
    deleteCategory,
    upsertJournalEntry,
    deleteJournalEntry,
    updateSettings,
    handleExportJson,
    handleExportCsv,
    handleImportJson,
    resetToSampleData,
    clearAllData,
  };
}
