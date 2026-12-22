import React, { useMemo, useState } from 'react';
import { ArrowRight, Check, ChevronLeft, ChevronRight } from 'lucide-react';
import {
  CompletionRecord,
  Habit,
  JournalEntry,
} from '../../domain/models/entities';
import {
  addDays,
  formatDateKey,
  formatMonthYear,
  formatReadableDate,
  getDaySummary,
  getHabitCountForDate,
  getTodayKey,
  isHabitScheduledForDate,
  parseDateKey,
} from '../../domain/usecases/habitMetrics';

interface CalendarViewProps {
  habits: Habit[];
  completionMap: Map<string, CompletionRecord>;
  journalEntries: JournalEntry[];
  weekStartsOn: 0 | 1;
  onToggleHabit: (habitId: string, dateKey: string) => void;
  onOpenJournalForDate: (dateKey: string) => void;
}

function getHeatmapShade(rate: number, hasScheduled: boolean): string {
  if (!hasScheduled || rate === 0) {
    return 'bg-[#EBEDF0] dark:bg-[#1E242E]';
  }
  if (rate < 40) return 'bg-[#99F6E4]/70 dark:bg-[#115E59]';
  if (rate < 75) return 'bg-[#2DD4BF]/70 dark:bg-[#0D9488]';
  if (rate < 100) return 'bg-[#0D9488] dark:bg-[#14B8A6]';
  return 'bg-[#0F766E] dark:bg-[#2DD4BF]';
}

export const CalendarView: React.FC<CalendarViewProps> = ({
  habits,
  completionMap,
  journalEntries,
  weekStartsOn,
  onToggleHabit,
  onOpenJournalForDate,
}) => {
  const todayKey = getTodayKey();
  const initialDate = parseDateKey(todayKey);
  const [viewYear, setViewYear] = useState(initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialDate.getMonth());
  const [selectedDate, setSelectedDate] = useState(todayKey);

  const weekdayHeaders =
    weekStartsOn === 1
      ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
      : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  const monthCells = useMemo(() => {
    const firstOfMonth = new Date(viewYear, viewMonth, 1, 12, 0, 0);
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const dow = firstOfMonth.getDay();
    const leadEmpty = weekStartsOn === 1 ? (dow + 6) % 7 : dow;
    const cells: Array<{
      dateKey: string;
      dayNum: number;
      inMonth: boolean;
      rate: number;
      completed: number;
      scheduled: number;
      hasJournal: boolean;
    } | null> = [];

    for (let i = 0; i < leadEmpty; i++) {
      cells.push(null);
    }

    const journalDateSet = new Set(journalEntries.map((j) => j.date));

    for (let d = 1; d <= daysInMonth; d++) {
      const dateKey = formatDateKey(new Date(viewYear, viewMonth, d, 12, 0, 0));
      const summary = getDaySummary(habits, completionMap, dateKey);
      cells.push({
        dateKey,
        dayNum: d,
        inMonth: true,
        rate: summary.rate,
        completed: summary.completed,
        scheduled: summary.scheduled,
        hasJournal: journalDateSet.has(dateKey),
      });
    }
    return cells;
  }, [viewYear, viewMonth, weekStartsOn, habits, completionMap, journalEntries]);

  // 16-week contribution heatmap ending today
  const heatmapWeeks = useMemo(() => {
    const totalWeeks = 16;
    const todayDt = parseDateKey(todayKey);
    const dow = todayDt.getDay();
    const offsetToEnd = weekStartsOn === 1 ? (6 - ((dow + 6) % 7)) : (6 - dow);
    const endKey = addDays(todayKey, offsetToEnd);
    const startKey = addDays(endKey, -(totalWeeks * 7 - 1));
    const weeks: Array<
      Array<{ dateKey: string; rate: number; scheduled: number; completed: number; isFuture: boolean }>
    > = [];
    for (let w = 0; w < totalWeeks; w++) {
      const col = [];
      for (let d = 0; d < 7; d++) {
        const dateKey = addDays(startKey, w * 7 + d);
        const s = getDaySummary(habits, completionMap, dateKey);
        col.push({
          dateKey,
          rate: s.rate,
          scheduled: s.scheduled,
          completed: s.completed,
          isFuture: dateKey > todayKey,
        });
      }
      weeks.push(col);
    }
    return weeks;
  }, [todayKey, weekStartsOn, habits, completionMap]);

  const selectedDayHabits = useMemo(
    () => habits.filter((h) => isHabitScheduledForDate(h, selectedDate)),
    [habits, selectedDate]
  );

  const selectedDaySummary = useMemo(
    () => getDaySummary(habits, completionMap, selectedDate),
    [habits, completionMap, selectedDate]
  );

  const selectedJournal = useMemo(
    () => journalEntries.find((j) => j.date === selectedDate),
    [journalEntries, selectedDate]
  );

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const jumpToday = () => {
    const dt = parseDateKey(todayKey);
    setViewYear(dt.getFullYear());
    setViewMonth(dt.getMonth());
    setSelectedDate(todayKey);
  };

  return (
    <div className="space-y-8 animate-settle">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#111827] dark:text-[#F3F4F6]">
            Calendar
          </h1>
          <p className="mt-1 text-sm text-[#525B69] dark:text-[#98A2B3]">
            Review past consistency, update missed check-ins, and revisit journal notes.
          </p>
        </div>
        <button
          type="button"
          onClick={jumpToday}
          className="h-9 px-3.5 rounded-xl bg-white dark:bg-[#151920] border border-[#E5E7EB] dark:border-[#242A33] text-xs font-medium text-[#111827] dark:text-[#F3F4F6] hover:bg-[#F3F4F6] dark:hover:bg-[#1E242E] transition-colors self-start sm:self-auto cursor-pointer"
        >
          Today
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Month Grid */}
        <section className="lg:col-span-8 rounded-2xl bg-white dark:bg-[#151920] border border-[#E5E7EB] dark:border-[#242A33] p-5 sm:p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-base font-semibold text-[#111827] dark:text-[#F3F4F6]">
              {formatMonthYear(viewYear, viewMonth)}
            </h2>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={goPrevMonth}
                aria-label="Previous month"
                className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center text-[#525B69] dark:text-[#98A2B3] hover:bg-[#F3F4F6] dark:hover:bg-[#1E242E] cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={goNextMonth}
                aria-label="Next month"
                className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center text-[#525B69] dark:text-[#98A2B3] hover:bg-[#F3F4F6] dark:hover:bg-[#1E242E] cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1.5 mb-2">
            {weekdayHeaders.map((label) => (
              <div
                key={label}
                className="text-center text-[11px] font-medium text-[#6B7280] dark:text-[#8E98A8] py-1"
              >
                {label}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
            {monthCells.map((cell, idx) => {
              if (!cell) {
                return <div key={`empty-${idx}`} className="aspect-square" />;
              }
              const isSelected = cell.dateKey === selectedDate;
              const isToday = cell.dateKey === todayKey;
              const isFuture = cell.dateKey > todayKey;

              return (
                <button
                  key={cell.dateKey}
                  type="button"
                  onClick={() => setSelectedDate(cell.dateKey)}
                  aria-label={`${formatReadableDate(cell.dateKey)}, ${cell.completed} of ${cell.scheduled} completed`}
                  aria-pressed={isSelected}
                  className={`aspect-square rounded-xl p-1.5 flex flex-col items-center justify-between border transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-[#111827] dark:border-[#F3F4F6] bg-[#111827] dark:bg-[#F3F4F6] text-white dark:text-[#111827]'
                      : isToday
                        ? 'border-[#0F766E] dark:border-[#2DD4BF] bg-[#F8FAFC] dark:bg-[#1A2029] text-[#111827] dark:text-[#F3F4F6]'
                        : 'border-[#ECEDEF] dark:border-[#212731] bg-transparent text-[#374151] dark:text-[#D1D5DB] hover:bg-[#F5F6F7] dark:hover:bg-[#1A2029]'
                  }`}
                >
                  <span className="text-xs sm:text-sm font-mono tabular-nums font-medium">
                    {cell.dayNum}
                  </span>

                  <div className="w-full px-0.5 flex flex-col items-center gap-1">
                    {!isFuture && cell.scheduled > 0 ? (
                      <div
                        className={`w-full h-1.5 rounded-full overflow-hidden ${
                          isSelected
                            ? 'bg-white/20 dark:bg-black/15'
                            : 'bg-[#E5E7EB] dark:bg-[#262C36]'
                        }`}
                      >
                        <div
                          className={`h-full rounded-full ${
                            isSelected
                              ? 'bg-[#5EEAD4] dark:bg-[#0F766E]'
                              : 'bg-[#0F766E] dark:bg-[#2DD4BF]'
                          }`}
                          style={{ width: `${cell.rate}%` }}
                        />
                      </div>
                    ) : (
                      <div className="h-1.5" />
                    )}
                    {cell.hasJournal && (
                      <span
                        className={`text-[9px] leading-none font-medium ${
                          isSelected
                            ? 'text-white/75 dark:text-black/60'
                            : 'text-[#6B7280] dark:text-[#8E98A8]'
                        }`}
                        title="Has journal note"
                      >
                        note
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Day Inspector */}
        <aside className="lg:col-span-4 rounded-2xl bg-white dark:bg-[#151920] border border-[#E5E7EB] dark:border-[#242A33] p-6 space-y-5">
          <div className="border-b border-[#ECEDEF] dark:border-[#212731] pb-4">
            <p className="text-xs text-[#6B7280] dark:text-[#8E98A8]">
              Selected date
            </p>
            <h2 className="mt-0.5 text-base font-semibold text-[#111827] dark:text-[#F3F4F6]">
              {formatReadableDate(selectedDate)}
            </h2>
            <p className="mt-1 text-xs font-mono tabular-nums text-[#525B69] dark:text-[#98A2B3]">
              {selectedDaySummary.completed} / {selectedDaySummary.scheduled} completed ·{' '}
              {selectedDaySummary.rate}%
            </p>
          </div>

          {selectedDayHabits.length === 0 ? (
            <p className="text-sm text-[#6B7280] dark:text-[#8E98A8]">
              No habits scheduled for this date.
            </p>
          ) : (
            <ul className="divide-y divide-[#ECEDEF] dark:divide-[#212731]">
              {selectedDayHabits.map((h) => {
                const count = getHabitCountForDate(completionMap, h.id, selectedDate);
                const done = count >= h.targetPerDay;
                return (
                  <li key={h.id} className="py-2.5">
                    <button
                      type="button"
                      onClick={() => onToggleHabit(h.id, selectedDate)}
                      className="w-full flex items-center justify-between gap-3 text-left cursor-pointer group"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`w-5 h-5 rounded-full flex items-center justify-center border shrink-0 transition-colors ${
                            done
                              ? 'border-transparent text-white'
                              : 'border-[#CBD5E1] dark:border-[#475569]'
                          }`}
                          style={done ? { backgroundColor: h.color } : undefined}
                        >
                          {done && <Check className="w-3 h-3 stroke-[2.75]" />}
                        </span>
                        <span
                          className={`text-sm truncate ${
                            done
                              ? 'text-[#6B7280] dark:text-[#8E98A8] line-through'
                              : 'text-[#111827] dark:text-[#F3F4F6] group-hover:text-[#0F766E] dark:group-hover:text-[#2DD4BF]'
                          }`}
                        >
                          {h.title}
                        </span>
                      </div>
                      <span className="text-xs font-mono tabular-nums text-[#6B7280] dark:text-[#8E98A8] shrink-0">
                        {count}/{h.targetPerDay}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          <div className="pt-3 border-t border-[#ECEDEF] dark:border-[#212731] space-y-2">
            <div className="text-xs font-medium text-[#525B69] dark:text-[#98A2B3]">
              {selectedJournal ? selectedJournal.title : 'No journal entry for this day'}
            </div>
            <button
              type="button"
              onClick={() => onOpenJournalForDate(selectedDate)}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#0F766E] dark:text-[#2DD4BF] hover:underline cursor-pointer"
            >
              <span>{selectedJournal ? 'Open journal entry' : 'Add reflection'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </aside>
      </div>

      {/* 16-Week Consistency Heatmap */}
      <section className="rounded-2xl bg-white dark:bg-[#151920] border border-[#E5E7EB] dark:border-[#242A33] p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-[#111827] dark:text-[#F3F4F6]">
              16-Week Consistency Heatmap
            </h2>
            <p className="text-xs text-[#6B7280] dark:text-[#8E98A8]">
              Select any square to inspect or edit that day&apos;s completions.
            </p>
          </div>
          <div className="flex items-center gap-1.5 text-[11px] text-[#6B7280] dark:text-[#8E98A8]">
            <span>Less</span>
            <span className="w-3 h-3 rounded-[3px] bg-[#EBEDF0] dark:bg-[#1E242E]" />
            <span className="w-3 h-3 rounded-[3px] bg-[#99F6E4]/70 dark:bg-[#115E59]" />
            <span className="w-3 h-3 rounded-[3px] bg-[#2DD4BF]/70 dark:bg-[#0D9488]" />
            <span className="w-3 h-3 rounded-[3px] bg-[#0F766E] dark:bg-[#2DD4BF]" />
            <span>More</span>
          </div>
        </div>

        <div className="overflow-x-auto pb-1">
          <div className="inline-flex gap-1.5">
            {heatmapWeeks.map((week, wi) => (
              <div key={wi} className="flex flex-col gap-1.5">
                {week.map((day) => {
                  const isSelected = day.dateKey === selectedDate;
                  return (
                    <button
                      key={day.dateKey}
                      type="button"
                      disabled={day.isFuture}
                      onClick={() => {
                        setSelectedDate(day.dateKey);
                        const dt = parseDateKey(day.dateKey);
                        setViewYear(dt.getFullYear());
                        setViewMonth(dt.getMonth());
                      }}
                      title={`${day.dateKey}: ${day.completed}/${day.scheduled} (${day.rate}%)`}
                      className={`w-4 h-4 sm:w-[18px] sm:h-[18px] rounded-[4px] transition-transform cursor-pointer disabled:opacity-20 disabled:cursor-default ${getHeatmapShade(
                        day.rate,
                        day.scheduled > 0
                      )} ${
                        isSelected
                          ? 'ring-2 ring-offset-1 ring-[#111827] dark:ring-[#F3F4F6] ring-offset-white dark:ring-offset-[#151920]'
                          : 'hover:scale-110'
                      }`}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
