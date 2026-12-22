import React, { useRef, useState } from 'react';
import {
  Bell,
  Download,
  FileSpreadsheet,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  HabitStoreState,
  ThemeMode,
  UserSettings,
} from '../../domain/models/entities';

interface SettingsViewProps {
  state: HabitStoreState;
  onUpdateSettings: (patch: Partial<UserSettings>) => void;
  onExportJson: () => void;
  onExportCsv: () => void;
  onImportJson: (file: File) => Promise<HabitStoreState>;
  onResetToSample: () => void;
  onClearAll: () => void;
  onNotify: (message: string) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  state,
  onUpdateSettings,
  onExportJson,
  onExportCsv,
  onImportJson,
  onResetToSample,
  onClearAll,
  onNotify,
}) => {
  const { settings } = state;
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [importError, setImportError] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const initials = settings.userName
    .trim()
    .split(/\s+/)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .slice(0, 2)
    .join('') || 'C';
  const [permissionState, setPermissionState] = useState<string>(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      return 'unsupported';
    }
    return Notification.permission;
  });

  const handleToggleReminders = async () => {
    if (settings.remindersEnabled) {
      onUpdateSettings({ remindersEnabled: false });
      onNotify('Reminders paused');
      return;
    }

    if (typeof window === 'undefined' || !('Notification' in window)) {
      onUpdateSettings({ remindersEnabled: true });
      setPermissionState('unsupported');
      onNotify('Reminders enabled (browser notifications unavailable here)');
      return;
    }

    if (Notification.permission === 'default') {
      try {
        const res = await Notification.requestPermission();
        setPermissionState(res);
        if (res === 'granted') {
          onUpdateSettings({ remindersEnabled: true });
          onNotify('Notifications enabled');
        } else {
          onNotify('Notification permission was declined');
        }
      } catch {
        onNotify('Could not request notification permission');
      }
    } else if (Notification.permission === 'granted') {
      setPermissionState('granted');
      onUpdateSettings({ remindersEnabled: true });
      onNotify('Reminders enabled');
    } else {
      setPermissionState('denied');
      onNotify('Allow notifications in your browser settings to receive alerts');
    }
  };

  const handleSendTestNotification = () => {
    if (
      typeof window !== 'undefined' &&
      'Notification' in window &&
      Notification.permission === 'granted'
    ) {
      try {
        new Notification('Cadence Reminder', {
          body: 'Quiet check-in: time for your next scheduled habit.',
        });
        onNotify('Test notification sent');
        return;
      } catch {
        // Fallback toast below
      }
    }
    onNotify('Test reminder preview: time for your next scheduled habit');
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError('');
    try {
      await onImportJson(file);
    } catch (err) {
      setImportError(
        err instanceof Error ? err.message : 'Unable to parse backup file.'
      );
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-8 animate-settle max-w-3xl">
      <div>
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#111827] dark:text-[#F3F4F6]">
          Settings
        </h1>
        <p className="mt-1 text-sm text-[#525B69] dark:text-[#98A2B3]">
          Customize appearance, reminders, preferences, and local backups.
        </p>
      </div>

      {/* Profile & Preferences */}
      <section className="rounded-2xl bg-white dark:bg-[#151920] border border-[#E5E7EB] dark:border-[#242A33] p-6 space-y-6">
        <div className="flex items-center gap-4">
          {avatarFailed ? (
            <span className="w-14 h-14 rounded-full bg-[#E5E7EB] dark:bg-[#262C36] text-base font-semibold text-[#374151] dark:text-[#D1D5DB] flex items-center justify-center shrink-0">
              {initials}
            </span>
          ) : (
            <img
              src="/src/assets/images/cadence_profile_avatar_1797930818683.jpg"
              alt={settings.userName}
              referrerPolicy="no-referrer"
              onError={() => setAvatarFailed(true)}
              className="w-14 h-14 rounded-full object-cover bg-[#E5E7EB] dark:bg-[#262C36] shrink-0"
            />
          )}
          <div className="flex-1 min-w-0">
            <label
              htmlFor="setting-name"
              className="block text-xs font-medium text-[#525B69] dark:text-[#98A2B3] mb-1"
            >
              Display name
            </label>
            <input
              id="setting-name"
              type="text"
              value={settings.userName}
              onChange={(e) => onUpdateSettings({ userName: e.target.value })}
              className="w-full max-w-xs h-10 px-3 rounded-xl bg-[#F8F9FA] dark:bg-[#0F1318] border border-[#D1D5DB] dark:border-[#2E3642] text-sm text-[#111827] dark:text-[#F3F4F6]"
            />
          </div>
        </div>

        <div className="pt-5 border-t border-[#ECEDEF] dark:border-[#212731] space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="text-sm font-medium text-[#111827] dark:text-[#F3F4F6]">
                Theme
              </div>
              <div className="text-xs text-[#6B7280] dark:text-[#8E98A8]">
                Choose Light, Dark, or follow your device appearance.
              </div>
            </div>
            <div className="inline-flex items-center p-1 rounded-xl bg-[#ECEEF1] dark:bg-[#0F1318] shrink-0">
              {(['light', 'dark', 'system'] as ThemeMode[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => onUpdateSettings({ theme: mode })}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition-colors cursor-pointer whitespace-nowrap ${
                    settings.theme === mode
                      ? 'bg-white dark:bg-[#252C38] text-[#111827] dark:text-[#F3F4F6] shadow-xs'
                      : 'text-[#525B69] dark:text-[#98A2B3] hover:text-[#111827] dark:hover:text-[#F3F4F6]'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-4 pt-3 border-t border-[#F0F2F4] dark:border-[#1E242E]">
            <div>
              <div className="text-sm font-medium text-[#111827] dark:text-[#F3F4F6]">
                First day of week
              </div>
              <div className="text-xs text-[#6B7280] dark:text-[#8E98A8]">
                Used in the weekly strip, calendar, and weekday statistics.
              </div>
            </div>
            <div className="inline-flex items-center p-1 rounded-xl bg-[#ECEEF1] dark:bg-[#0F1318] shrink-0">
              {(
                [
                  { value: 1, label: 'Monday' },
                  { value: 0, label: 'Sunday' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onUpdateSettings({ weekStartsOn: opt.value })}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    settings.weekStartsOn === opt.value
                      ? 'bg-white dark:bg-[#252C38] text-[#111827] dark:text-[#F3F4F6] shadow-xs'
                      : 'text-[#525B69] dark:text-[#98A2B3]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-4 pt-3 border-t border-[#F0F2F4] dark:border-[#1E242E]">
            <div>
              <div className="text-sm font-medium text-[#111827] dark:text-[#F3F4F6]">
                Compact checklist rows
              </div>
              <div className="text-xs text-[#6B7280] dark:text-[#8E98A8]">
                Show more habits at once with tighter vertical spacing.
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.compactMode}
              onClick={() => onUpdateSettings({ compactMode: !settings.compactMode })}
              className={`relative w-11 h-6 rounded-full transition-colors cursor-pointer shrink-0 ${
                settings.compactMode
                  ? 'bg-[#0F766E] dark:bg-[#2DD4BF]'
                  : 'bg-[#D1D5DB] dark:bg-[#374151]'
              }`}
            >
              <span
                className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white dark:bg-[#0D1014] transition-transform ${
                  settings.compactMode ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <div className="flex items-center justify-between gap-4 pt-3 border-t border-[#F0F2F4] dark:border-[#1E242E]">
            <div>
              <div className="text-sm font-medium text-[#111827] dark:text-[#F3F4F6]">
                Reduce motion
              </div>
              <div className="text-xs text-[#6B7280] dark:text-[#8E98A8]">
                Minimize transitions and entrance animations across the app.
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.reduceMotion}
              onClick={() => onUpdateSettings({ reduceMotion: !settings.reduceMotion })}
              className={`relative w-11 h-6 rounded-full transition-colors cursor-pointer shrink-0 ${
                settings.reduceMotion
                  ? 'bg-[#0F766E] dark:bg-[#2DD4BF]'
                  : 'bg-[#D1D5DB] dark:bg-[#374151]'
              }`}
            >
              <span
                className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white dark:bg-[#0D1014] transition-transform ${
                  settings.reduceMotion ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </div>
      </section>

      {/* Notifications */}
      <section className="rounded-2xl bg-white dark:bg-[#151920] border border-[#E5E7EB] dark:border-[#242A33] p-6 space-y-5">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Bell className="w-4 h-4 text-[#0F766E] dark:text-[#2DD4BF] mt-1 shrink-0" />
            <div>
              <h2 className="text-base font-semibold text-[#111827] dark:text-[#F3F4F6]">
                Reminders
              </h2>
              <p className="text-xs text-[#6B7280] dark:text-[#8E98A8] mt-0.5">
                Receive browser alerts at each habit&apos;s scheduled reminder time.
                {permissionState === 'denied' && ' Browser permission is currently blocked.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.remindersEnabled}
            onClick={handleToggleReminders}
            className={`relative w-11 h-6 rounded-full transition-colors cursor-pointer shrink-0 ${
              settings.remindersEnabled
                ? 'bg-[#0F766E] dark:bg-[#2DD4BF]'
                : 'bg-[#D1D5DB] dark:bg-[#374151]'
            }`}
          >
            <span
              className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white dark:bg-[#0D1014] transition-transform ${
                settings.remindersEnabled ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4 border-t border-[#ECEDEF] dark:border-[#212731]">
          <div className="flex items-center gap-3">
            <label
              htmlFor="daily-digest"
              className="text-sm text-[#374151] dark:text-[#D1D5DB]"
            >
              Daily check-in time
            </label>
            <input
              id="daily-digest"
              type="time"
              value={settings.dailyDigestTime}
              onChange={(e) => onUpdateSettings({ dailyDigestTime: e.target.value })}
              className="h-9 px-2.5 rounded-lg bg-[#F8F9FA] dark:bg-[#0F1318] border border-[#D1D5DB] dark:border-[#2E3642] text-xs font-mono tabular-nums text-[#111827] dark:text-[#F3F4F6]"
            />
          </div>
          <button
            type="button"
            onClick={handleSendTestNotification}
            className="h-9 px-3.5 rounded-xl border border-[#E5E7EB] dark:border-[#2E3642] text-xs font-medium text-[#111827] dark:text-[#F3F4F6] hover:bg-[#F3F4F6] dark:hover:bg-[#1E242E] transition-colors self-start sm:self-auto cursor-pointer"
          >
            Send test reminder
          </button>
        </div>
      </section>

      {/* Backup & Restore */}
      <section className="rounded-2xl bg-white dark:bg-[#151920] border border-[#E5E7EB] dark:border-[#242A33] p-6 space-y-5">
        <div>
          <h2 className="text-base font-semibold text-[#111827] dark:text-[#F3F4F6]">
            Backup &amp; Export
          </h2>
          <p className="mt-1 text-xs text-[#6B7280] dark:text-[#8E98A8]">
            Your data stays locally on this device ({state.habits.length} habits ·{' '}
            {state.completions.length} check-ins · {state.journalEntries.length} journal entries).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onExportJson}
            className="h-10 px-4 rounded-xl bg-[#111827] dark:bg-[#F3F4F6] text-white dark:text-[#111827] text-sm font-medium inline-flex items-center gap-2 hover:opacity-90 transition-opacity cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Export JSON backup</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="h-10 px-4 rounded-xl border border-[#D1D5DB] dark:border-[#2E3642] text-sm font-medium text-[#111827] dark:text-[#F3F4F6] inline-flex items-center gap-2 hover:bg-[#F3F4F6] dark:hover:bg-[#1E242E] transition-colors cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            <span>Restore from JSON</span>
          </button>

          <button
            type="button"
            onClick={onExportCsv}
            className="h-10 px-4 rounded-xl border border-[#D1D5DB] dark:border-[#2E3642] text-sm font-medium text-[#111827] dark:text-[#F3F4F6] inline-flex items-center gap-2 hover:bg-[#F3F4F6] dark:hover:bg-[#1E242E] transition-colors cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Export CSV</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFileChange}
            className="hidden"
          />
        </div>

        {importError && (
          <p className="text-xs text-[#DC2626] dark:text-[#F87171]" role="alert">
            {importError}
          </p>
        )}
      </section>

      {/* Data Reset */}
      <section className="rounded-2xl bg-white dark:bg-[#151920] border border-[#E5E7EB] dark:border-[#242A33] p-6 space-y-4">
        <h2 className="text-base font-semibold text-[#111827] dark:text-[#F3F4F6]">
          Data Management
        </h2>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onResetToSample}
            className="h-9 px-3.5 rounded-xl border border-[#D1D5DB] dark:border-[#2E3642] text-xs font-medium text-[#374151] dark:text-[#D1D5DB] inline-flex items-center gap-2 hover:bg-[#F3F4F6] dark:hover:bg-[#1E242E] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Load sample routine</span>
          </button>

          {!confirmClear ? (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="h-9 px-3.5 rounded-xl border border-[#FECACA] dark:border-[#7F1D1D] text-xs font-medium text-[#DC2626] dark:text-[#F87171] inline-flex items-center gap-2 hover:bg-[#FEE2E2]/50 dark:hover:bg-[#7F1D1D]/25 transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear all local data</span>
            </button>
          ) : (
            <div className="inline-flex items-center gap-2">
              <span className="text-xs text-[#DC2626] dark:text-[#F87171]">
                Erase all habits, logs, and notes?
              </span>
              <button
                type="button"
                onClick={() => {
                  onClearAll();
                  setConfirmClear(false);
                }}
                className="h-8 px-3 rounded-lg bg-[#DC2626] text-white text-xs font-medium cursor-pointer"
              >
                Confirm
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="h-8 px-3 rounded-lg text-xs text-[#525B69] dark:text-[#98A2B3] cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
