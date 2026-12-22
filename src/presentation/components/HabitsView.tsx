import React, { useMemo, useState } from 'react';
import {
  Archive,
  ArchiveRestore,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import {
  Category,
  CompletionRecord,
  Habit,
  HABIT_ACCENT_PALETTE,
} from '../../domain/models/entities';
import {
  addDays,
  formatScheduleLabel,
  getHabitCountForDate,
  getHabitStreak,
  getTodayKey,
  isHabitScheduledForDate,
} from '../../domain/usecases/habitMetrics';

interface HabitsViewProps {
  habits: Habit[];
  categories: Category[];
  completionMap: Map<string, CompletionRecord>;
  onOpenNewHabit: () => void;
  onEditHabit: (habit: Habit) => void;
  onToggleArchive: (habitId: string) => void;
  onDeleteHabit: (habitId: string) => void;
  onAddCategory: (name: string, color: string) => void;
  onDeleteCategory: (categoryId: string) => void;
}

type StatusFilter = 'active' | 'archived' | 'all';

export const HabitsView: React.FC<HabitsViewProps> = ({
  habits,
  categories,
  completionMap,
  onOpenNewHabit,
  onEditHabit,
  onToggleArchive,
  onDeleteHabit,
  onAddCategory,
  onDeleteCategory,
}) => {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('active');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [query, setQuery] = useState('');
  const [newCatName, setNewCatName] = useState('');
  const [newCatColor, setNewCatColor] = useState(HABIT_ACCENT_PALETTE[0].hex);

  const today = getTodayKey();
  const last7Keys = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDays(today, i - 6)),
    [today]
  );

  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return habits.filter((h) => {
      if (statusFilter === 'active' && h.archived) return false;
      if (statusFilter === 'archived' && !h.archived) return false;
      if (categoryFilter !== 'all' && h.categoryId !== categoryFilter) return false;
      if (
        q &&
        !h.title.toLowerCase().includes(q) &&
        !h.description.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [habits, statusFilter, categoryFilter, query]);

  const handleCreateCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    onAddCategory(newCatName, newCatColor);
    setNewCatName('');
  };

  return (
    <div className="space-y-8 animate-settle">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#111827] dark:text-[#F3F4F6]">
            Habits
          </h1>
          <p className="mt-1 text-sm text-[#525B69] dark:text-[#98A2B3]">
            Manage routines, schedules, goals, and categories in one place.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenNewHabit}
          className="h-10 px-4 rounded-xl bg-[#0F766E] hover:bg-[#0D625B] dark:bg-[#2DD4BF] dark:hover:bg-[#14B8A6] text-white dark:text-[#042F2E] text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>New Habit</span>
        </button>
      </div>

      {/* Filters & Search Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center p-1 rounded-xl bg-[#ECEEF1] dark:bg-[#171C24]">
            {(
              [
                { id: 'active', label: 'Active' },
                { id: 'archived', label: 'Archived' },
                { id: 'all', label: 'All' },
              ] as { id: StatusFilter; label: string }[]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setStatusFilter(opt.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  statusFilter === opt.id
                    ? 'bg-white dark:bg-[#252C38] text-[#111827] dark:text-[#F3F4F6] shadow-xs'
                    : 'text-[#525B69] dark:text-[#98A2B3] hover:text-[#111827] dark:hover:text-[#F3F4F6]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter by category"
            className="h-9 px-3 rounded-xl bg-white dark:bg-[#151920] border border-[#E5E7EB] dark:border-[#242A33] text-xs font-medium text-[#374151] dark:text-[#D1D5DB]"
          >
            <option value="all">All categories</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>

        <div className="relative w-full md:w-64">
          <Search className="w-4 h-4 text-[#8E98A8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search habits..."
            className="w-full h-10 pl-9 pr-3 rounded-xl bg-white dark:bg-[#151920] border border-[#E5E7EB] dark:border-[#242A33] text-sm text-[#111827] dark:text-[#F3F4F6] placeholder:text-[#8E98A8]"
          />
        </div>
      </div>

      {/* Habit List */}
      <section className="rounded-2xl bg-white dark:bg-[#151920] border border-[#E5E7EB] dark:border-[#242A33] overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <p className="text-sm font-medium text-[#111827] dark:text-[#F3F4F6]">
              No matching habits
            </p>
            <p className="text-xs text-[#6B7280] dark:text-[#8E98A8]">
              Try adjusting your filter or create a new habit to get started.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#ECEDEF] dark:border-[#212731] text-xs font-medium text-[#6B7280] dark:text-[#8E98A8]">
                  <th className="py-3 pl-5 pr-4">Habit</th>
                  <th className="py-3 px-4 hidden sm:table-cell">Schedule</th>
                  <th className="py-3 px-4 hidden md:table-cell">Last 7 days</th>
                  <th className="py-3 px-4 text-right">Streak</th>
                  <th className="py-3 pl-4 pr-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECEDEF] dark:divide-[#212731]">
                {filtered.map((habit) => {
                  const cat = categoryMap.get(habit.categoryId);
                  const streak = getHabitStreak(habit, completionMap, today);
                  return (
                    <tr
                      key={habit.id}
                      className="hover:bg-[#F9FAFB] dark:hover:bg-[#191E26] transition-colors"
                    >
                      <td className="py-3.5 pl-5 pr-4">
                        <div className="flex items-start gap-3">
                          <span
                            className="w-2.5 h-2.5 rounded-full mt-1.5 shrink-0"
                            style={{ backgroundColor: habit.color }}
                            aria-hidden="true"
                          />
                          <div className="min-w-0">
                            <div className="text-sm font-medium text-[#111827] dark:text-[#F3F4F6]">
                              {habit.title}
                            </div>
                            <div className="text-xs text-[#6B7280] dark:text-[#8E98A8] mt-0.5">
                              {cat?.name ?? 'General'} · {habit.targetPerDay}{' '}
                              {habit.unit}
                              {habit.archived ? ' · Archived' : ''}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#525B69] dark:text-[#98A2B3] hidden sm:table-cell whitespace-nowrap">
                        {formatScheduleLabel(habit)}
                        {habit.reminderTime ? ` · ${habit.reminderTime}` : ''}
                      </td>
                      <td className="py-3.5 px-4 hidden md:table-cell">
                        <div className="flex items-center gap-1" aria-label="Last 7 days completion">
                          {last7Keys.map((dk) => {
                            const scheduled = isHabitScheduledForDate(habit, dk);
                            const count = getHabitCountForDate(completionMap, habit.id, dk);
                            const done = count >= habit.targetPerDay;
                            const partial = count > 0 && count < habit.targetPerDay;
                            return (
                              <span
                                key={dk}
                                title={`${dk}: ${count}/${habit.targetPerDay}`}
                                className="w-3.5 h-3.5 rounded-[4px] border border-black/5 dark:border-white/5"
                                style={{
                                  backgroundColor: !scheduled
                                    ? 'transparent'
                                    : done
                                      ? habit.color
                                      : partial
                                        ? `${habit.color}55`
                                        : 'rgba(148, 163, 184, 0.22)',
                                }}
                              />
                            );
                          })}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-sm tabular-nums text-[#111827] dark:text-[#F3F4F6] whitespace-nowrap">
                        {streak.current}d
                        <span className="block text-[11px] text-[#6B7280] dark:text-[#8E98A8]">
                          best {streak.longest}d
                        </span>
                      </td>
                      <td className="py-3.5 pl-4 pr-5">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => onEditHabit(habit)}
                            aria-label={`Edit ${habit.title}`}
                            className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center text-[#525B69] dark:text-[#98A2B3] hover:text-[#111827] dark:hover:text-[#F3F4F6] hover:bg-[#ECEEF1] dark:hover:bg-[#252C38] transition-colors cursor-pointer"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onToggleArchive(habit.id)}
                            aria-label={
                              habit.archived
                                ? `Restore ${habit.title}`
                                : `Archive ${habit.title}`
                            }
                            className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center text-[#525B69] dark:text-[#98A2B3] hover:text-[#111827] dark:hover:text-[#F3F4F6] hover:bg-[#ECEEF1] dark:hover:bg-[#252C38] transition-colors cursor-pointer"
                          >
                            {habit.archived ? (
                              <ArchiveRestore className="w-4 h-4" />
                            ) : (
                              <Archive className="w-4 h-4" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteHabit(habit.id)}
                            aria-label={`Delete ${habit.title}`}
                            className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center text-[#525B69] dark:text-[#98A2B3] hover:text-[#DC2626] dark:hover:text-[#F87171] hover:bg-[#FEE2E2]/60 dark:hover:bg-[#7F1D1D]/30 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Categories Management */}
      <section className="rounded-2xl bg-white dark:bg-[#151920] border border-[#E5E7EB] dark:border-[#242A33] p-6 space-y-5">
        <div>
          <h2 className="text-base font-semibold text-[#111827] dark:text-[#F3F4F6]">
            Categories
          </h2>
          <p className="mt-0.5 text-xs text-[#6B7280] dark:text-[#8E98A8]">
            Organize habits into focused life areas for cleaner statistics.
          </p>
        </div>

        <ul className="divide-y divide-[#ECEDEF] dark:divide-[#212731]">
          {categories.map((cat) => {
            const count = habits.filter((h) => h.categoryId === cat.id).length;
            return (
              <li key={cat.id} className="py-3 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className="w-3 h-3 rounded-full shrink-0"
                    style={{ backgroundColor: cat.color }}
                    aria-hidden="true"
                  />
                  <span className="text-sm font-medium text-[#111827] dark:text-[#F3F4F6]">
                    {cat.name}
                  </span>
                  <span className="text-xs font-mono tabular-nums text-[#6B7280] dark:text-[#8E98A8]">
                    {count} {count === 1 ? 'habit' : 'habits'}
                  </span>
                </div>
                {categories.length > 1 && (
                  <button
                    type="button"
                    onClick={() => onDeleteCategory(cat.id)}
                    aria-label={`Remove ${cat.name} category`}
                    className="text-xs text-[#6B7280] dark:text-[#8E98A8] hover:text-[#DC2626] dark:hover:text-[#F87171] transition-colors cursor-pointer"
                  >
                    Remove
                  </button>
                )}
              </li>
            );
          })}
        </ul>

        <form
          onSubmit={handleCreateCategory}
          className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-3"
        >
          <input
            type="text"
            value={newCatName}
            onChange={(e) => setNewCatName(e.target.value)}
            placeholder="New category name"
            className="flex-1 h-10 px-3.5 rounded-xl bg-[#F8F9FA] dark:bg-[#0F1318] border border-[#D1D5DB] dark:border-[#2E3642] text-sm text-[#111827] dark:text-[#F3F4F6] placeholder:text-[#8E98A8]"
          />
          <div className="flex items-center gap-1.5">
            {HABIT_ACCENT_PALETTE.slice(0, 6).map((s) => (
              <button
                key={s.hex}
                type="button"
                onClick={() => setNewCatColor(s.hex)}
                aria-label={s.label}
                aria-pressed={newCatColor === s.hex}
                className={`w-6 h-6 rounded-full cursor-pointer transition-transform ${
                  newCatColor === s.hex
                    ? 'ring-2 ring-offset-2 ring-[#111827] dark:ring-[#F3F4F6] ring-offset-white dark:ring-offset-[#151920]'
                    : ''
                }`}
                style={{ backgroundColor: s.hex }}
              />
            ))}
          </div>
          <button
            type="submit"
            className="h-10 px-4 rounded-xl bg-[#111827] dark:bg-[#F3F4F6] text-white dark:text-[#111827] text-sm font-medium hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
          >
            Add category
          </button>
        </form>
      </section>
    </div>
  );
};
