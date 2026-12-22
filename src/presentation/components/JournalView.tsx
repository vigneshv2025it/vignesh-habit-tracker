import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Plus, Search, Trash2 } from 'lucide-react';
import {
  Habit,
  JournalEntry,
  MOOD_LABELS,
  MoodLevel,
} from '../../domain/models/entities';
import {
  formatReadableDate,
  formatShortDate,
  getTodayKey,
} from '../../domain/usecases/habitMetrics';

interface JournalViewProps {
  entries: JournalEntry[];
  habits: Habit[];
  initialDate: string | null;
  onClearInitialDate: () => void;
  onSaveEntry: (input: {
    id?: string;
    date: string;
    title: string;
    body: string;
    mood: MoodLevel;
    linkedHabitIds: string[];
  }) => JournalEntry;
  onDeleteEntry: (entryId: string) => void;
}

export const JournalView: React.FC<JournalViewProps> = ({
  entries,
  habits,
  initialDate,
  onClearInitialDate,
  onSaveEntry,
  onDeleteEntry,
}) => {
  const [query, setQuery] = useState('');
  const [activeId, setActiveId] = useState<string | null>(null);
  const [draftDate, setDraftDate] = useState(getTodayKey());
  const [draftTitle, setDraftTitle] = useState('');
  const [draftBody, setDraftBody] = useState('');
  const [draftMood, setDraftMood] = useState<MoodLevel>(4);
  const [draftLinkedIds, setDraftLinkedIds] = useState<string[]>([]);
  const [savedNotice, setSavedNotice] = useState<string>('');
  const savedTimerRef = useRef<number | null>(null);
  const initializedRef = useRef(false);

  useEffect(() => {
    return () => {
      if (savedTimerRef.current !== null) {
        window.clearTimeout(savedTimerRef.current);
      }
    };
  }, []);

  const sortedEntries = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...entries]
      .filter((e) => {
        if (!q) return true;
        return (
          e.title.toLowerCase().includes(q) ||
          e.body.toLowerCase().includes(q) ||
          e.date.includes(q)
        );
      })
      .sort((a, b) => b.date.localeCompare(a.date) || b.updatedAt.localeCompare(a.updatedAt));
  }, [entries, query]);

  const loadEntryIntoEditor = (entry: JournalEntry) => {
    setActiveId(entry.id);
    setDraftDate(entry.date);
    setDraftTitle(entry.title);
    setDraftBody(entry.body);
    setDraftMood(entry.mood);
    setDraftLinkedIds(entry.linkedHabitIds);
    setSavedNotice('');
  };

  const startNewEntry = (dateKey: string = getTodayKey()) => {
    setActiveId(null);
    setDraftDate(dateKey);
    setDraftTitle('');
    setDraftBody('');
    setDraftMood(4);
    setDraftLinkedIds([]);
    setSavedNotice('');
  };

  // Handle cross-view navigation from Dashboard/Calendar and initial selection
  useEffect(() => {
    if (initialDate) {
      const existing = entries.find((e) => e.date === initialDate);
      if (existing) {
        loadEntryIntoEditor(existing);
      } else {
        startNewEntry(initialDate);
      }
      initializedRef.current = true;
      onClearInitialDate();
    } else if (!initializedRef.current && sortedEntries.length > 0) {
      loadEntryIntoEditor(sortedEntries[0]);
      initializedRef.current = true;
    }
  }, [initialDate, entries, sortedEntries, onClearInitialDate]);

  const handleSave = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!draftTitle.trim() && !draftBody.trim()) return;
    const saved = onSaveEntry({
      id: activeId ?? undefined,
      date: draftDate,
      title: draftTitle,
      body: draftBody,
      mood: draftMood,
      linkedHabitIds: draftLinkedIds,
    });
    setActiveId(saved.id);
    setSavedNotice('Saved locally');
    if (savedTimerRef.current !== null) {
      window.clearTimeout(savedTimerRef.current);
    }
    savedTimerRef.current = window.setTimeout(() => {
      setSavedNotice('');
      savedTimerRef.current = null;
    }, 2500);
  };

  const toggleLinkedHabit = (habitId: string) => {
    setDraftLinkedIds((prev) =>
      prev.includes(habitId) ? prev.filter((id) => id !== habitId) : [...prev, habitId]
    );
  };

  const activeHabits = habits.filter((h) => !h.archived);

  return (
    <div className="space-y-6 animate-settle">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#111827] dark:text-[#F3F4F6]">
            Journal
          </h1>
          <p className="mt-1 text-sm text-[#525B69] dark:text-[#98A2B3]">
            Reflect on your daily energy, friction points, and small wins.
          </p>
        </div>
        <button
          type="button"
          onClick={() => startNewEntry(getTodayKey())}
          className="h-10 px-4 rounded-xl bg-[#0F766E] hover:bg-[#0D625B] dark:bg-[#2DD4BF] dark:hover:bg-[#14B8A6] text-white dark:text-[#042F2E] text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>New Entry</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Entry List Rail */}
        <section className="lg:col-span-4 rounded-2xl bg-white dark:bg-[#151920] border border-[#E5E7EB] dark:border-[#242A33] overflow-hidden">
          <div className="p-3 border-b border-[#ECEDEF] dark:border-[#212731]">
            <div className="relative">
              <Search className="w-4 h-4 text-[#8E98A8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search reflections..."
                className="w-full h-9 pl-9 pr-3 rounded-lg bg-[#F5F6F7] dark:bg-[#0F1318] text-sm text-[#111827] dark:text-[#F3F4F6] placeholder:text-[#8E98A8]"
              />
            </div>
          </div>

          {sortedEntries.length === 0 ? (
            <div className="p-6 text-center text-xs text-[#6B7280] dark:text-[#8E98A8]">
              No journal entries match your search.
            </div>
          ) : (
            <ul className="divide-y divide-[#ECEDEF] dark:divide-[#212731] max-h-[540px] overflow-y-auto">
              {sortedEntries.map((entry) => {
                const selected = entry.id === activeId;
                return (
                  <li key={entry.id}>
                    <button
                      type="button"
                      onClick={() => loadEntryIntoEditor(entry)}
                      className={`w-full text-left px-4 py-3.5 transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[#F0F2F4] dark:bg-[#1E242E]'
                          : 'hover:bg-[#F8F9FA] dark:hover:bg-[#191E26]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px] text-[#6B7280] dark:text-[#8E98A8]">
                        <span className="font-mono tabular-nums">
                          {formatShortDate(entry.date)}
                        </span>
                        <span>{MOOD_LABELS[entry.mood]}</span>
                      </div>
                      <div className="mt-1 text-sm font-medium text-[#111827] dark:text-[#F3F4F6] truncate">
                        {entry.title}
                      </div>
                      <p className="mt-0.5 text-xs text-[#525B69] dark:text-[#98A2B3] line-clamp-2 leading-relaxed">
                        {entry.body || 'Empty reflection'}
                      </p>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Distraction-Free Editor */}
        <section className="lg:col-span-8 rounded-2xl bg-white dark:bg-[#151920] border border-[#E5E7EB] dark:border-[#242A33] p-6 sm:p-8">
          <form onSubmit={handleSave} className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#ECEDEF] dark:border-[#212731] pb-4">
              <div>
                <label htmlFor="journal-date" className="sr-only">
                  Entry date
                </label>
                <input
                  id="journal-date"
                  type="date"
                  value={draftDate}
                  onChange={(e) => setDraftDate(e.target.value)}
                  className="text-xs font-mono tabular-nums px-2.5 py-1.5 rounded-lg bg-[#F5F6F7] dark:bg-[#0F1318] border border-[#E5E7EB] dark:border-[#262C36] text-[#374151] dark:text-[#D1D5DB]"
                />
                <span className="ml-3 text-xs text-[#6B7280] dark:text-[#8E98A8] hidden sm:inline">
                  {formatReadableDate(draftDate)}
                </span>
              </div>

              <div className="flex items-center gap-3">
                {savedNotice && (
                  <span className="text-xs text-[#0F766E] dark:text-[#2DD4BF] inline-flex items-center gap-1">
                    <Check className="w-3.5 h-3.5" />
                    {savedNotice}
                  </span>
                )}
                {activeId && (
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteEntry(activeId);
                      startNewEntry(getTodayKey());
                    }}
                    aria-label="Delete entry"
                    className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center text-[#6B7280] dark:text-[#8E98A8] hover:text-[#DC2626] dark:hover:text-[#F87171] hover:bg-[#FEE2E2]/60 dark:hover:bg-[#7F1D1D]/30 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
                <button
                  type="submit"
                  className="h-9 px-4 rounded-xl bg-[#111827] dark:bg-[#F3F4F6] text-white dark:text-[#111827] text-xs font-medium hover:opacity-90 transition-opacity whitespace-nowrap cursor-pointer"
                >
                  Save entry
                </button>
              </div>
            </div>

            <input
              type="text"
              value={draftTitle}
              onChange={(e) => setDraftTitle(e.target.value)}
              placeholder="Title for today's reflection..."
              className="w-full text-xl sm:text-2xl font-semibold font-display bg-transparent border-0 p-0 text-[#111827] dark:text-[#F3F4F6] placeholder:text-[#9CA3AF] dark:placeholder:text-[#4B5563] focus:outline-none"
            />

            {/* Calm Mood Selector */}
            <div className="space-y-2">
              <span className="block text-xs font-medium text-[#525B69] dark:text-[#98A2B3]">
                Energy &amp; mood
              </span>
              <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#F0F2F4] dark:bg-[#0F1318]">
                {([1, 2, 3, 4, 5] as MoodLevel[]).map((level) => (
                  <button
                    key={level}
                    type="button"
                    onClick={() => setDraftMood(level)}
                    aria-pressed={draftMood === level}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      draftMood === level
                        ? 'bg-white dark:bg-[#232A35] text-[#111827] dark:text-[#F3F4F6] shadow-xs'
                        : 'text-[#525B69] dark:text-[#98A2B3] hover:text-[#111827] dark:hover:text-[#F3F4F6]'
                    }`}
                  >
                    {MOOD_LABELS[level]}
                  </button>
                ))}
              </div>
            </div>

            <textarea
              value={draftBody}
              onChange={(e) => setDraftBody(e.target.value)}
              placeholder="What felt effortless today? What deserves a gentler approach tomorrow?"
              rows={9}
              className="w-full bg-transparent border-0 p-0 text-[15px] leading-relaxed text-[#374151] dark:text-[#D1D5DB] placeholder:text-[#9CA3AF] dark:placeholder:text-[#4B5563] resize-y focus:outline-none"
            />

            {activeHabits.length > 0 && (
              <div className="pt-4 border-t border-[#ECEDEF] dark:border-[#212731] space-y-2.5">
                <span className="block text-xs font-medium text-[#525B69] dark:text-[#98A2B3]">
                  Related habits
                </span>
                <div className="flex flex-wrap gap-2">
                  {activeHabits.map((h) => {
                    const selected = draftLinkedIds.includes(h.id);
                    return (
                      <button
                        key={h.id}
                        type="button"
                        onClick={() => toggleLinkedHabit(h.id)}
                        aria-pressed={selected}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                          selected
                            ? 'bg-[#0F766E] dark:bg-[#2DD4BF] text-white dark:text-[#042F2E] border-transparent'
                            : 'bg-transparent text-[#525B69] dark:text-[#98A2B3] border-[#E5E7EB] dark:border-[#262C36] hover:border-[#9CA3AF]'
                        }`}
                      >
                        {h.title}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </form>
        </section>
      </div>
    </div>
  );
};
