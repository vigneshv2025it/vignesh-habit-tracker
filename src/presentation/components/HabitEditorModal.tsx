import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import {
  Category,
  FrequencyType,
  Habit,
  HABIT_ACCENT_PALETTE,
  TimeOfDay,
  TIME_OF_DAY_LABELS,
} from '../../domain/models/entities';

interface HabitEditorModalProps {
  isOpen: boolean;
  editingHabit: Habit | null;
  categories: Category[];
  onClose: () => void;
  onSave: (data: Omit<Habit, 'id' | 'createdAt' | 'archived'>, habitId?: string) => void;
}

const WEEKDAY_CHIPS = [
  { day: 1, short: 'M', label: 'Monday' },
  { day: 2, short: 'T', label: 'Tuesday' },
  { day: 3, short: 'W', label: 'Wednesday' },
  { day: 4, short: 'T', label: 'Thursday' },
  { day: 5, short: 'F', label: 'Friday' },
  { day: 6, short: 'S', label: 'Saturday' },
  { day: 0, short: 'S', label: 'Sunday' },
];

export const HabitEditorModal: React.FC<HabitEditorModalProps> = ({
  isOpen,
  editingHabit,
  categories,
  onClose,
  onSave,
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? '');
  const [frequency, setFrequency] = useState<FrequencyType>('daily');
  const [customDays, setCustomDays] = useState<number[]>([1, 2, 3, 4, 5]);
  const [targetPerDay, setTargetPerDay] = useState(1);
  const [unit, setUnit] = useState('session');
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>('morning');
  const [reminderTime, setReminderTime] = useState('');
  const [color, setColor] = useState(HABIT_ACCENT_PALETTE[0].hex);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (editingHabit) {
      setTitle(editingHabit.title);
      setDescription(editingHabit.description);
      setCategoryId(editingHabit.categoryId);
      setFrequency(editingHabit.frequency);
      setCustomDays(editingHabit.customDays);
      setTargetPerDay(editingHabit.targetPerDay);
      setUnit(editingHabit.unit);
      setTimeOfDay(editingHabit.timeOfDay);
      setReminderTime(editingHabit.reminderTime ?? '');
      setColor(editingHabit.color);
    } else {
      setTitle('');
      setDescription('');
      setCategoryId(categories[0]?.id ?? '');
      setFrequency('daily');
      setCustomDays([1, 2, 3, 4, 5]);
      setTargetPerDay(1);
      setUnit('session');
      setTimeOfDay('morning');
      setReminderTime('');
      setColor(HABIT_ACCENT_PALETTE[0].hex);
    }
  }, [isOpen, editingHabit, categories]);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const toggleCustomDay = (day: number) => {
    setCustomDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) {
      setError('Give this habit a clear name.');
      return;
    }
    if (frequency === 'custom' && customDays.length === 0) {
      setError('Select at least one day of the week.');
      return;
    }
    onSave(
      {
        title: trimmed,
        description: description.trim(),
        categoryId: categoryId || categories[0]?.id || 'cat-wellness',
        frequency,
        customDays: frequency === 'daily' ? [0, 1, 2, 3, 4, 5, 6] : frequency === 'weekdays' ? [1, 2, 3, 4, 5] : frequency === 'weekends' ? [0, 6] : customDays,
        targetPerDay: Math.max(1, Math.min(200, Math.round(targetPerDay) || 1)),
        unit: unit.trim() || 'session',
        timeOfDay,
        reminderTime: reminderTime.trim() ? reminderTime.trim() : null,
        color,
      },
      editingHabit?.id
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-[2px] p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="habit-editor-title"
    >
      <div
        className="w-full sm:max-w-lg max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#151920] border border-[#E5E7EB] dark:border-[#262C36] shadow-2xl animate-sheet"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile grab handle */}
        <div className="sm:hidden flex justify-center pt-3">
          <div className="w-10 h-1 rounded-full bg-[#D1D5DB] dark:bg-[#374151]" />
        </div>

        <div className="px-6 pt-5 pb-4 flex items-center justify-between border-b border-[#ECEDEF] dark:border-[#232933]">
          <h2
            id="habit-editor-title"
            className="text-lg font-semibold text-[#111827] dark:text-[#F3F4F6]"
          >
            {editingHabit ? 'Edit Habit' : 'New Habit'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center text-[#525B69] dark:text-[#98A2B3] hover:bg-[#F3F4F6] dark:hover:bg-[#1E242E] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div>
            <label
              htmlFor="habit-title"
              className="block text-sm font-medium text-[#374151] dark:text-[#D1D5DB] mb-1.5"
            >
              Habit name
            </label>
            <input
              id="habit-title"
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (error) setError('');
              }}
              placeholder="Morning sunlight walk"
              autoFocus
              className="w-full h-11 px-3.5 rounded-xl bg-[#F8F9FA] dark:bg-[#0F1318] border border-[#D1D5DB] dark:border-[#2E3642] text-sm text-[#111827] dark:text-[#F3F4F6] placeholder:text-[#8E98A8]"
            />
          </div>

          <div>
            <label
              htmlFor="habit-desc"
              className="block text-sm font-medium text-[#374151] dark:text-[#D1D5DB] mb-1.5"
            >
              Cue or note <span className="font-normal text-[#6B7280] dark:text-[#8E98A8]">(optional)</span>
            </label>
            <input
              id="habit-desc"
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="20 minutes outside before checking messages"
              className="w-full h-11 px-3.5 rounded-xl bg-[#F8F9FA] dark:bg-[#0F1318] border border-[#D1D5DB] dark:border-[#2E3642] text-sm text-[#111827] dark:text-[#F3F4F6] placeholder:text-[#8E98A8]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="habit-cat"
                className="block text-sm font-medium text-[#374151] dark:text-[#D1D5DB] mb-1.5"
              >
                Category
              </label>
              <select
                id="habit-cat"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-[#F8F9FA] dark:bg-[#0F1318] border border-[#D1D5DB] dark:border-[#2E3642] text-sm text-[#111827] dark:text-[#F3F4F6]"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="habit-time"
                className="block text-sm font-medium text-[#374151] dark:text-[#D1D5DB] mb-1.5"
              >
                Time of day
              </label>
              <select
                id="habit-time"
                value={timeOfDay}
                onChange={(e) => setTimeOfDay(e.target.value as TimeOfDay)}
                className="w-full h-11 px-3 rounded-xl bg-[#F8F9FA] dark:bg-[#0F1318] border border-[#D1D5DB] dark:border-[#2E3642] text-sm text-[#111827] dark:text-[#F3F4F6]"
              >
                {(Object.keys(TIME_OF_DAY_LABELS) as TimeOfDay[]).map((t) => (
                  <option key={t} value={t}>
                    {TIME_OF_DAY_LABELS[t]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Schedule Frequency */}
          <div>
            <span className="block text-sm font-medium text-[#374151] dark:text-[#D1D5DB] mb-2">
              Schedule
            </span>
            <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-[#F0F2F4] dark:bg-[#0F1318]">
              {(
                [
                  { id: 'daily', label: 'Daily' },
                  { id: 'weekdays', label: 'Weekdays' },
                  { id: 'weekends', label: 'Weekends' },
                  { id: 'custom', label: 'Custom' },
                ] as { id: FrequencyType; label: string }[]
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setFrequency(opt.id)}
                  className={`py-2 px-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                    frequency === opt.id
                      ? 'bg-white dark:bg-[#232A35] text-[#111827] dark:text-[#F3F4F6] shadow-xs'
                      : 'text-[#525B69] dark:text-[#98A2B3] hover:text-[#111827] dark:hover:text-[#F3F4F6]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {frequency === 'custom' && (
              <div className="mt-3 flex items-center justify-between gap-1.5">
                {WEEKDAY_CHIPS.map((d) => {
                  const selected = customDays.includes(d.day);
                  return (
                    <button
                      key={d.day}
                      type="button"
                      onClick={() => toggleCustomDay(d.day)}
                      aria-label={d.label}
                      aria-pressed={selected}
                      className={`flex-1 h-10 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[#0F766E] dark:bg-[#2DD4BF] text-white dark:text-[#042F2E]'
                          : 'bg-[#F0F2F4] dark:bg-[#1E242E] text-[#525B69] dark:text-[#98A2B3]'
                      }`}
                    >
                      {d.short}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Target & Unit */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            <div>
              <label
                htmlFor="habit-target"
                className="block text-sm font-medium text-[#374151] dark:text-[#D1D5DB] mb-1.5"
              >
                Daily goal
              </label>
              <input
                id="habit-target"
                type="number"
                min={1}
                max={200}
                value={targetPerDay}
                onChange={(e) => setTargetPerDay(Number(e.target.value))}
                className="w-full h-11 px-3.5 rounded-xl bg-[#F8F9FA] dark:bg-[#0F1318] border border-[#D1D5DB] dark:border-[#2E3642] text-sm font-mono tabular-nums text-[#111827] dark:text-[#F3F4F6]"
              />
            </div>

            <div>
              <label
                htmlFor="habit-unit"
                className="block text-sm font-medium text-[#374151] dark:text-[#D1D5DB] mb-1.5"
              >
                Unit
              </label>
              <input
                id="habit-unit"
                type="text"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                placeholder="glasses, min..."
                className="w-full h-11 px-3.5 rounded-xl bg-[#F8F9FA] dark:bg-[#0F1318] border border-[#D1D5DB] dark:border-[#2E3642] text-sm text-[#111827] dark:text-[#F3F4F6]"
              />
            </div>

            <div className="col-span-2 sm:col-span-1">
              <label
                htmlFor="habit-reminder"
                className="block text-sm font-medium text-[#374151] dark:text-[#D1D5DB] mb-1.5"
              >
                Reminder
              </label>
              <input
                id="habit-reminder"
                type="time"
                value={reminderTime}
                onChange={(e) => setReminderTime(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-[#F8F9FA] dark:bg-[#0F1318] border border-[#D1D5DB] dark:border-[#2E3642] text-sm font-mono tabular-nums text-[#111827] dark:text-[#F3F4F6]"
              />
            </div>
          </div>

          {/* Ring accent hue */}
          <div>
            <span className="block text-sm font-medium text-[#374151] dark:text-[#D1D5DB] mb-2">
              Ring color
            </span>
            <div className="flex items-center gap-2.5 flex-wrap">
              {HABIT_ACCENT_PALETTE.map((swatch) => {
                const active = color.toLowerCase() === swatch.hex.toLowerCase();
                return (
                  <button
                    key={swatch.hex}
                    type="button"
                    onClick={() => setColor(swatch.hex)}
                    aria-label={swatch.label}
                    aria-pressed={active}
                    className={`w-8 h-8 rounded-full transition-transform cursor-pointer ${
                      active
                        ? 'ring-2 ring-offset-2 ring-[#111827] dark:ring-[#F3F4F6] ring-offset-white dark:ring-offset-[#151920] scale-105'
                        : 'hover:scale-105'
                    }`}
                    style={{ backgroundColor: swatch.hex }}
                  />
                );
              })}
            </div>
          </div>

          {error && (
            <p className="text-sm text-[#DC2626] dark:text-[#F87171]" role="alert">
              {error}
            </p>
          )}

          <div className="pt-3 flex items-center justify-end gap-3 border-t border-[#ECEDEF] dark:border-[#232933]">
            <button
              type="button"
              onClick={onClose}
              className="h-10 px-4 rounded-xl text-sm font-medium text-[#525B69] dark:text-[#98A2B3] hover:bg-[#F3F4F6] dark:hover:bg-[#1E242E] transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="h-10 px-5 rounded-xl bg-[#0F766E] hover:bg-[#0D625B] dark:bg-[#2DD4BF] dark:hover:bg-[#14B8A6] text-white dark:text-[#042F2E] text-sm font-medium transition-colors cursor-pointer"
            >
              {editingHabit ? 'Save changes' : 'Create habit'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
