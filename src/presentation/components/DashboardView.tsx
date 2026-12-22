import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Minus,
  Pencil,
  Plus,
} from 'lucide-react';
import {
  Category,
  CompletionRecord,
  Habit,
  JournalEntry,
  StatisticsCache,
  TimeOfDay,
  TIME_OF_DAY_LABELS,
} from '../../domain/models/entities';
import {
  addDays,
  formatReadableDate,
  formatShortDate,
  getDaySummary,
  getHabitCountForDate,
  getHabitStreak,
  getTodayKey,
  isHabitScheduledForDate,
  parseDateKey,
} from '../../domain/usecases/habitMetrics';
import { ProgressRing } from './ProgressRing';

interface DashboardViewProps {
  habits: Habit[];
  categories: Category[];
  completionMap: Map<string, CompletionRecord>;
  journalEntries: JournalEntry[];
  stats: StatisticsCache;
  userName: string;
  selectedDate: string;
  weekStartsOn: 0 | 1;
  compactMode: boolean;
  onSelectDate: (dateKey: string) => void;
  onToggleHabit: (habitId: string, dateKey: string) => void;
  onIncrementHabit: (habitId: string, dateKey: string, delta: number) => void;
  onEditHabit: (habit: Habit) => void;
  onOpenNewHabit: () => void;
  onOpenJournalForDate: (dateKey: string) => void;
}

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  habits,
  categories,
  completionMap,
  journalEntries,
  stats,
  userName,
  selectedDate,
  weekStartsOn,
  compactMode,
  onSelectDate,
  onToggleHabit,
  onIncrementHabit,
  onEditHabit,
  onOpenNewHabit,
  onOpenJournalForDate,
}) => {
  const [heroImageFailed, setHeroImageFailed] = useState(false);
  const todayKey = getTodayKey();
  const isToday = selectedDate === todayKey;
  const firstName = userName.trim().split(/\s+/)[0] || 'there';

  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories]
  );

  const scheduledHabits = useMemo(
    () => habits.filter((h) => isHabitScheduledForDate(h, selectedDate)),
    [habits, selectedDate]
  );

  const daySummary = useMemo(
    () => getDaySummary(habits, completionMap, selectedDate),
    [habits, completionMap, selectedDate]
  );

  const groupedHabits = useMemo(() => {
    const groups: Record<TimeOfDay, Habit[]> = {
      morning: [],
      anytime: [],
      evening: [],
    };
    for (const h of scheduledHabits) {
      groups[h.timeOfDay].push(h);
    }
    return groups;
  }, [scheduledHabits]);

  // 7-day strip centered around selectedDate's week
  const weekDays = useMemo(() => {
    const dt = parseDateKey(selectedDate);
    const dow = dt.getDay();
    const diffToStart = weekStartsOn === 1 ? (dow + 6) % 7 : dow;
    const startKey = addDays(selectedDate, -diffToStart);
    return Array.from({ length: 7 }, (_, i) => {
      const dateKey = addDays(startKey, i);
      const d = parseDateKey(dateKey);
      const summary = getDaySummary(habits, completionMap, dateKey);
      return {
        dateKey,
        weekdayShort: d.toLocaleDateString(undefined, { weekday: 'short' }),
        dayNum: d.getDate(),
        isToday: dateKey === todayKey,
        isSelected: dateKey === selectedDate,
        isFuture: dateKey > todayKey,
        summary,
      };
    });
  }, [selectedDate, weekStartsOn, habits, completionMap, todayKey]);

  const dateJournal = useMemo(
    () => journalEntries.find((j) => j.date === selectedDate),
    [journalEntries, selectedDate]
  );

  const rowPad = compactMode ? 'py-2.5' : 'py-3.5';

  return (
    <div className="space-y-8 animate-settle">
      {/* Top Editorial Focus Split */}
      <section className="rounded-2xl bg-white dark:bg-[#151920] border border-[#E5E7EB] dark:border-[#242A33] overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div>
            <p className="text-sm text-[#525B69] dark:text-[#98A2B3]">
              {isToday ? 'Today' : formatShortDate(selectedDate)} ·{' '}
              {formatReadableDate(selectedDate)}
            </p>
            <h1 className="mt-1.5 text-2xl sm:text-3xl font-semibold tracking-tight text-[#111827] dark:text-[#F3F4F6]">
              {isToday ? `${getGreeting()}, ${firstName}` : 'Daily Review'}
            </h1>
            <p className="mt-2 text-sm sm:text-[15px] text-[#525B69] dark:text-[#98A2B3] max-w-lg leading-relaxed">
              {daySummary.scheduled === 0
                ? 'No habits scheduled for this date. Add a ritual or switch days to review past progress.'
                : daySummary.completed === daySummary.scheduled
                  ? 'Every scheduled habit for this day is complete. Take a quiet moment to reflect.'
                  : `${daySummary.scheduled - daySummary.completed} of ${daySummary.scheduled} scheduled ${daySummary.scheduled === 1 ? 'habit' : 'habits'} remaining to close your day.`}
            </p>
          </div>

          <div className="flex items-center gap-5 pt-2">
            <ProgressRing
              progress={daySummary.scheduled > 0 ? daySummary.rate / 100 : 0}
              size={64}
              strokeWidth={5}
              ariaLabel="Daily completion progress"
            >
              <span className="text-sm font-mono font-semibold tabular-nums text-[#111827] dark:text-[#F3F4F6]">
                {daySummary.rate}%
              </span>
            </ProgressRing>
            <div className="space-y-0.5">
              <div className="text-base font-semibold text-[#111827] dark:text-[#F3F4F6] tabular-nums">
                {daySummary.completed} / {daySummary.scheduled} completed
              </div>
              <div className="text-xs text-[#525B69] dark:text-[#98A2B3] tabular-nums">
                {stats.currentGlobalStreak}-day active streak · {stats.completionRate30d}% 30-day average
              </div>
            </div>
          </div>
        </div>

        <div className="hidden lg:block lg:col-span-5 relative min-h-[210px] bg-gradient-to-br from-[#E7ECE9] to-[#DCE3DE] dark:from-[#1B222A] dark:to-[#131920]">
          {!heroImageFailed && (
            <img
              src="/src/assets/images/cadence_morning_light_1797930820262.jpg"
              alt="Soft morning light across a stone table with a ceramic cup and eucalyptus leaf"
              referrerPolicy="no-referrer"
              onError={() => setHeroImageFailed(true)}
              className="absolute inset-0 w-full h-full object-cover"
            />
          )}
        </div>
      </section>

      {/* Clean 4-Column KPI Strip */}
      <section
        className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 border-b border-[#E5E7EB] dark:border-[#242A33] pb-6"
        aria-label="Key habit metrics"
      >
        <div>
          <div className="text-xs text-[#525B69] dark:text-[#98A2B3]">Today</div>
          <div className="mt-1 text-2xl font-semibold font-mono tabular-nums text-[#111827] dark:text-[#F3F4F6]">
            {daySummary.completed}/{daySummary.scheduled}
          </div>
        </div>
        <div>
          <div className="text-xs text-[#525B69] dark:text-[#98A2B3]">Current streak</div>
          <div className="mt-1 text-2xl font-semibold font-mono tabular-nums text-[#111827] dark:text-[#F3F4F6]">
            {stats.currentGlobalStreak}d
          </div>
        </div>
        <div>
          <div className="text-xs text-[#525B69] dark:text-[#98A2B3]">30-day rate</div>
          <div className="mt-1 text-2xl font-semibold font-mono tabular-nums text-[#111827] dark:text-[#F3F4F6]">
            {stats.completionRate30d}%
          </div>
        </div>
        <div>
          <div className="text-xs text-[#525B69] dark:text-[#98A2B3]">Perfect days (30d)</div>
          <div className="mt-1 text-2xl font-semibold font-mono tabular-nums text-[#111827] dark:text-[#F3F4F6]">
            {stats.perfectDays30d}
          </div>
        </div>
      </section>

      {/* Week Scroller */}
      <section className="space-y-3" aria-label="Week date selector">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold text-[#111827] dark:text-[#F3F4F6]">
              This Week
            </h2>
            {!isToday && (
              <button
                type="button"
                onClick={() => onSelectDate(todayKey)}
                className="text-xs font-medium text-[#0F766E] dark:text-[#2DD4BF] hover:underline cursor-pointer"
              >
                Jump to today
              </button>
            )}
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onSelectDate(addDays(selectedDate, -7))}
              aria-label="Previous week"
              className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center text-[#525B69] dark:text-[#98A2B3] hover:bg-white dark:hover:bg-[#151920] transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onSelectDate(addDays(selectedDate, 7))}
              aria-label="Next week"
              className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center text-[#525B69] dark:text-[#98A2B3] hover:bg-white dark:hover:bg-[#151920] transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-2">
          {weekDays.map((day) => {
            const pct = day.summary.scheduled > 0 ? day.summary.rate : 0;
            return (
              <button
                key={day.dateKey}
                type="button"
                onClick={() => onSelectDate(day.dateKey)}
                className={`min-h-[68px] py-2.5 px-1 rounded-xl flex flex-col items-center justify-between gap-1.5 border transition-colors cursor-pointer ${
                  day.isSelected
                    ? 'bg-[#111827] dark:bg-[#F3F4F6] text-white dark:text-[#111827] border-[#111827] dark:border-[#F3F4F6]'
                    : 'bg-white dark:bg-[#151920] text-[#374151] dark:text-[#D1D5DB] border-[#E5E7EB] dark:border-[#242A33] hover:border-[#9CA3AF] dark:hover:border-[#3B4454]'
                }`}
                aria-pressed={day.isSelected}
              >
                <span
                  className={`text-[11px] font-medium ${
                    day.isSelected
                      ? 'text-white/75 dark:text-[#111827]/70'
                      : 'text-[#6B7280] dark:text-[#8E98A8]'
                  }`}
                >
                  {day.weekdayShort}
                </span>
                <span className="text-sm font-semibold font-mono tabular-nums">
                  {day.dayNum}
                </span>
                <div className="w-6 h-1 rounded-full overflow-hidden bg-[#E5E7EB]/80 dark:bg-[#2A313D]">
                  {day.summary.scheduled > 0 && !day.isFuture && (
                    <div
                      className={`h-full rounded-full ${
                        day.isSelected
                          ? 'bg-[#5EEAD4] dark:bg-[#0F766E]'
                          : 'bg-[#0F766E] dark:bg-[#2DD4BF]'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Main Grid: Checklist + Daily Reflection Rail */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 space-y-6">
          {scheduledHabits.length === 0 ? (
            <div className="rounded-2xl bg-white dark:bg-[#151920] border border-[#E5E7EB] dark:border-[#242A33] p-10 text-center space-y-4">
              <p className="text-base font-medium text-[#111827] dark:text-[#F3F4F6]">
                A quiet slate for {formatShortDate(selectedDate)}
              </p>
              <p className="text-sm text-[#525B69] dark:text-[#98A2B3] max-w-sm mx-auto">
                Start with one small, repeatable habit you want to practice every day.
              </p>
              <button
                type="button"
                onClick={onOpenNewHabit}
                className="inline-flex items-center gap-2 h-10 px-5 rounded-xl bg-[#0F766E] hover:bg-[#0D625B] dark:bg-[#2DD4BF] dark:hover:bg-[#14B8A6] text-white dark:text-[#042F2E] text-sm font-medium transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Create your first habit</span>
              </button>
            </div>
          ) : (
            (['morning', 'anytime', 'evening'] as TimeOfDay[]).map((bucket) => {
              const items = groupedHabits[bucket];
              if (items.length === 0) return null;
              const doneInBucket = items.filter((h) => {
                const count = getHabitCountForDate(completionMap, h.id, selectedDate);
                return count >= h.targetPerDay;
              }).length;

              return (
                <section
                  key={bucket}
                  className="rounded-2xl bg-white dark:bg-[#151920] border border-[#E5E7EB] dark:border-[#242A33] overflow-hidden"
                >
                  <div className="px-5 py-3.5 border-b border-[#ECEDEF] dark:border-[#212731] flex items-center justify-between">
                    <h2 className="text-sm font-semibold text-[#111827] dark:text-[#F3F4F6]">
                      {TIME_OF_DAY_LABELS[bucket]}
                    </h2>
                    <span className="text-xs font-mono tabular-nums text-[#6B7280] dark:text-[#8E98A8]">
                      {doneInBucket}/{items.length}
                    </span>
                  </div>

                  <ul className="divide-y divide-[#ECEDEF] dark:divide-[#212731]">
                    {items.map((habit) => {
                      const count = getHabitCountForDate(
                        completionMap,
                        habit.id,
                        selectedDate
                      );
                      const completed = count >= habit.targetPerDay;
                      const ratio = Math.min(1, count / Math.max(1, habit.targetPerDay));
                      const cat = categoryMap.get(habit.categoryId);
                      const streak = getHabitStreak(habit, completionMap, selectedDate);
                      const isQuantified = habit.targetPerDay > 1;

                      return (
                        <li
                          key={habit.id}
                          className={`px-4 sm:px-5 ${rowPad} flex items-center justify-between gap-3 hover:bg-[#F9FAFB] dark:hover:bg-[#191E26] transition-colors`}
                        >
                          <div className="flex items-center gap-3.5 min-w-0 flex-1">
                            {/* Tactile Ring Toggle */}
                            <button
                              type="button"
                              onClick={() => onToggleHabit(habit.id, selectedDate)}
                              aria-label={
                                completed
                                  ? `Mark ${habit.title} incomplete`
                                  : `Complete ${habit.title}`
                              }
                              aria-pressed={completed}
                              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full cursor-pointer active:scale-95 transition-transform shrink-0"
                            >
                              <ProgressRing
                                progress={ratio}
                                size={36}
                                strokeWidth={3}
                                color={habit.color}
                              >
                                {completed ? (
                                  <span
                                    className="w-6 h-6 rounded-full flex items-center justify-center text-white"
                                    style={{ backgroundColor: habit.color }}
                                  >
                                    <Check className="w-3.5 h-3.5 stroke-[2.75]" />
                                  </span>
                                ) : isQuantified && count > 0 ? (
                                  <span className="text-[11px] font-mono font-semibold tabular-nums text-[#374151] dark:text-[#D1D5DB]">
                                    {count}
                                  </span>
                                ) : null}
                              </ProgressRing>
                            </button>

                            <button
                              type="button"
                              onClick={() => onEditHabit(habit)}
                              className="text-left min-w-0 flex-1 cursor-pointer group"
                            >
                              <div
                                className={`text-[15px] font-medium truncate transition-colors ${
                                  completed
                                    ? 'text-[#6B7280] dark:text-[#8E98A8] line-through decoration-[#9CA3AF]'
                                    : 'text-[#111827] dark:text-[#F3F4F6] group-hover:text-[#0F766E] dark:group-hover:text-[#2DD4BF]'
                                }`}
                              >
                                {habit.title}
                              </div>
                              <div className="mt-0.5 flex items-center flex-wrap gap-x-1.5 text-xs text-[#6B7280] dark:text-[#8E98A8]">
                                <span>{cat?.name ?? 'General'}</span>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono tabular-nums">
                                  {streak.current}d streak
                                </span>
                                {habit.reminderTime && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span className="font-mono tabular-nums">
                                      {habit.reminderTime}
                                    </span>
                                  </>
                                )}
                              </div>
                            </button>
                          </div>

                          {/* Right Controls: Quantified stepper or subtle edit */}
                          <div className="flex items-center gap-2 shrink-0">
                            {isQuantified ? (
                              <div className="flex items-center gap-1 rounded-lg bg-[#F3F4F6] dark:bg-[#1E242E] p-0.5">
                                <button
                                  type="button"
                                  disabled={count === 0}
                                  onClick={() =>
                                    onIncrementHabit(
                                      habit.id,
                                      selectedDate,
                                      habit.unit === 'min' ? -5 : -1
                                    )
                                  }
                                  aria-label={`Decrease ${habit.title}`}
                                  className="min-h-[34px] min-w-[34px] rounded-md flex items-center justify-center text-[#374151] dark:text-[#D1D5DB] hover:bg-white dark:hover:bg-[#2A323F] transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
                                >
                                  <Minus className="w-3.5 h-3.5" />
                                </button>
                                <span className="px-2 text-xs font-mono tabular-nums text-[#111827] dark:text-[#F3F4F6] whitespace-nowrap">
                                  {count}/{habit.targetPerDay} {habit.unit}
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    onIncrementHabit(
                                      habit.id,
                                      selectedDate,
                                      habit.unit === 'min' ? 5 : 1
                                    )
                                  }
                                  aria-label={`Increase ${habit.title}`}
                                  className="min-h-[34px] min-w-[34px] rounded-md flex items-center justify-center text-[#374151] dark:text-[#D1D5DB] hover:bg-white dark:hover:bg-[#2A323F] transition-colors cursor-pointer"
                                >
                                  <Plus className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => onEditHabit(habit)}
                                aria-label={`Edit ${habit.title}`}
                                className="min-h-[38px] min-w-[38px] rounded-lg flex items-center justify-center text-[#8E98A8] hover:text-[#111827] dark:hover:text-[#F3F4F6] hover:bg-[#F3F4F6] dark:hover:bg-[#1E242E] transition-colors cursor-pointer"
                              >
                                <Pencil className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              );
            })
          )}
        </div>

        {/* Right Rail: Reflection & Quick Overview */}
        <aside className="lg:col-span-4 space-y-6">
          <section className="rounded-2xl bg-white dark:bg-[#151920] border border-[#E5E7EB] dark:border-[#242A33] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#111827] dark:text-[#F3F4F6]">
                Daily Journal
              </h2>
              <span className="text-xs text-[#6B7280] dark:text-[#8E98A8]">
                {formatShortDate(selectedDate)}
              </span>
            </div>

            {dateJournal ? (
              <div className="space-y-2.5">
                <h3 className="text-[15px] font-medium text-[#111827] dark:text-[#F3F4F6]">
                  {dateJournal.title}
                </h3>
                <p className="text-sm text-[#525B69] dark:text-[#98A2B3] leading-relaxed line-clamp-4 whitespace-pre-line">
                  {dateJournal.body}
                </p>
              </div>
            ) : (
              <p className="text-sm text-[#525B69] dark:text-[#98A2B3] leading-relaxed">
                Capture what helped your rhythm today, what got in the way, and one calm intention for tomorrow.
              </p>
            )}

            <button
              type="button"
              onClick={() => onOpenJournalForDate(selectedDate)}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#0F766E] dark:text-[#2DD4BF] hover:underline cursor-pointer"
            >
              <span>{dateJournal ? 'Open entry' : 'Write reflection'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </section>

          {stats.categoryBreakdown.length > 0 && (
            <section className="rounded-2xl bg-white dark:bg-[#151920] border border-[#E5E7EB] dark:border-[#242A33] p-6 space-y-4">
              <h2 className="text-sm font-semibold text-[#111827] dark:text-[#F3F4F6]">
                30-Day Consistency
              </h2>
              <div className="space-y-3.5">
                {stats.categoryBreakdown.map((cat) => (
                  <div key={cat.categoryId} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-[#374151] dark:text-[#D1D5DB]">
                        {cat.categoryName}
                      </span>
                      <span className="font-mono tabular-nums text-[#6B7280] dark:text-[#8E98A8]">
                        {cat.rate}%
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[#EBEDF0] dark:bg-[#232933] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${cat.rate}%`,
                          backgroundColor: cat.color,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
};
