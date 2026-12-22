/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useMemo, useState } from 'react';
import { AppRoute, Habit, ThemeMode } from './domain/models/entities';
import { getDaySummary, getTodayKey } from './domain/usecases/habitMetrics';
import { useHabitStore } from './presentation/hooks/useHabitStore';
import { AppShell } from './presentation/components/AppShell';
import { DashboardView } from './presentation/components/DashboardView';
import { HabitsView } from './presentation/components/HabitsView';
import { CalendarView } from './presentation/components/CalendarView';
import { StatisticsView } from './presentation/components/StatisticsView';
import { JournalView } from './presentation/components/JournalView';
import { SettingsView } from './presentation/components/SettingsView';
import { HabitEditorModal } from './presentation/components/HabitEditorModal';
import { Toast } from './presentation/components/Toast';

export default function App() {
  const store = useHabitStore();
  const [route, setRoute] = useState<AppRoute>('dashboard');
  const [selectedDate, setSelectedDate] = useState<string>(getTodayKey());
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  const [journalTargetDate, setJournalTargetDate] = useState<string | null>(null);

  const todaySummary = useMemo(
    () => getDaySummary(store.state.habits, store.completionMap, getTodayKey()),
    [store.state.habits, store.completionMap]
  );

  const handleOpenNewHabit = () => {
    setEditingHabit(null);
    setEditorOpen(true);
  };

  const handleEditHabit = (habit: Habit) => {
    setEditingHabit(habit);
    setEditorOpen(true);
  };

  const handleSaveHabit = (
    data: Omit<Habit, 'id' | 'createdAt' | 'archived'>,
    habitId?: string
  ) => {
    if (habitId) {
      store.updateHabit(habitId, data);
    } else {
      store.addHabit(data);
    }
  };

  const handleCycleTheme = () => {
    const order: ThemeMode[] = ['light', 'dark', 'system'];
    const idx = order.indexOf(store.state.settings.theme);
    const next = order[(idx + 1) % order.length];
    store.updateSettings({ theme: next });
  };

  const handleOpenJournalForDate = (dateKey: string) => {
    setJournalTargetDate(dateKey);
    setRoute('journal');
  };

  const handleClearJournalDate = useCallback(() => {
    setJournalTargetDate(null);
  }, []);

  return (
    <>
      <AppShell
        activeRoute={route}
        onNavigate={setRoute}
        onOpenNewHabit={handleOpenNewHabit}
        todayCompleted={todaySummary.completed}
        todayScheduled={todaySummary.scheduled}
        theme={store.state.settings.theme}
        onCycleTheme={handleCycleTheme}
        userName={store.state.settings.userName}
      >
        {route === 'dashboard' && (
          <DashboardView
            habits={store.state.habits}
            categories={store.state.categories}
            completionMap={store.completionMap}
            journalEntries={store.state.journalEntries}
            stats={store.state.statisticsCache}
            userName={store.state.settings.userName}
            selectedDate={selectedDate}
            weekStartsOn={store.state.settings.weekStartsOn}
            compactMode={store.state.settings.compactMode}
            onSelectDate={setSelectedDate}
            onToggleHabit={store.toggleHabitCompletion}
            onIncrementHabit={store.incrementHabitCount}
            onEditHabit={handleEditHabit}
            onOpenNewHabit={handleOpenNewHabit}
            onOpenJournalForDate={handleOpenJournalForDate}
          />
        )}

        {route === 'habits' && (
          <HabitsView
            habits={store.state.habits}
            categories={store.state.categories}
            completionMap={store.completionMap}
            onOpenNewHabit={handleOpenNewHabit}
            onEditHabit={handleEditHabit}
            onToggleArchive={store.toggleArchiveHabit}
            onDeleteHabit={store.deleteHabit}
            onAddCategory={store.addCategory}
            onDeleteCategory={store.deleteCategory}
          />
        )}

        {route === 'calendar' && (
          <CalendarView
            habits={store.state.habits}
            completionMap={store.completionMap}
            journalEntries={store.state.journalEntries}
            weekStartsOn={store.state.settings.weekStartsOn}
            onToggleHabit={store.toggleHabitCompletion}
            onOpenJournalForDate={handleOpenJournalForDate}
          />
        )}

        {route === 'statistics' && (
          <StatisticsView
            habits={store.state.habits}
            completionMap={store.completionMap}
            stats={store.state.statisticsCache}
            achievements={store.achievements}
            weekStartsOn={store.state.settings.weekStartsOn}
          />
        )}

        {route === 'journal' && (
          <JournalView
            entries={store.state.journalEntries}
            habits={store.state.habits}
            initialDate={journalTargetDate}
            onClearInitialDate={handleClearJournalDate}
            onSaveEntry={store.upsertJournalEntry}
            onDeleteEntry={store.deleteJournalEntry}
          />
        )}

        {route === 'settings' && (
          <SettingsView
            state={store.state}
            onUpdateSettings={store.updateSettings}
            onExportJson={store.handleExportJson}
            onExportCsv={store.handleExportCsv}
            onImportJson={store.handleImportJson}
            onResetToSample={store.resetToSampleData}
            onClearAll={store.clearAllData}
            onNotify={store.showToast}
          />
        )}
      </AppShell>

      <HabitEditorModal
        isOpen={editorOpen}
        editingHabit={editingHabit}
        categories={store.state.categories}
        onClose={() => setEditorOpen(false)}
        onSave={handleSaveHabit}
      />

      <Toast toast={store.toast} onDismiss={store.dismissToast} />
    </>
  );
}
