import React, { useState } from 'react';
import {
  BarChart3,
  BookOpen,
  Calendar,
  CheckSquare,
  ListChecks,
  Plus,
  Settings,
} from 'lucide-react';
import { AppRoute, ThemeMode } from '../../domain/models/entities';

interface AppShellProps {
  activeRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  onOpenNewHabit: () => void;
  todayCompleted: number;
  todayScheduled: number;
  theme: ThemeMode;
  onCycleTheme: () => void;
  userName: string;
  children: React.ReactNode;
}

const NAV_ITEMS: { id: AppRoute; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'Today', icon: CheckSquare },
  { id: 'habits', label: 'Habits', icon: ListChecks },
  { id: 'calendar', label: 'Calendar', icon: Calendar },
  { id: 'statistics', label: 'Stats', icon: BarChart3 },
  { id: 'journal', label: 'Journal', icon: BookOpen },
];

export const AppShell: React.FC<AppShellProps> = ({
  activeRoute,
  onNavigate,
  onOpenNewHabit,
  todayCompleted,
  todayScheduled,
  theme,
  onCycleTheme,
  userName,
  children,
}) => {
  const [avatarFailed, setAvatarFailed] = useState(false);
  const todayRatio = todayScheduled > 0 ? Math.round((todayCompleted / todayScheduled) * 100) : 0;
  const initials = userName
    .trim()
    .split(/\s+/)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .slice(0, 2)
    .join('') || 'C';

  return (
    <div className="min-h-screen flex bg-[#F5F6F7] dark:bg-[#0D1014] text-[#111827] dark:text-[#F3F4F6]">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-60 xl:w-64 lg:fixed lg:inset-y-0 lg:left-0 bg-white dark:bg-[#13171D] border-r border-[#E5E7EB] dark:border-[#242A33] z-30">
        {/* Brand Wordmark */}
        <div className="px-6 pt-7 pb-6 flex items-center justify-between">
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="text-xl font-semibold tracking-tight font-display text-[#111827] dark:text-[#F3F4F6] whitespace-nowrap shrink-0"
          >
            Cadence
          </button>
        </div>

        {/* Primary Action */}
        <div className="px-4 pb-6">
          <button
            type="button"
            onClick={onOpenNewHabit}
            className="w-full h-10 px-4 rounded-xl bg-[#0F766E] hover:bg-[#0D625B] dark:bg-[#2DD4BF] dark:hover:bg-[#14B8A6] text-white dark:text-[#042F2E] text-sm font-medium flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>New Habit</span>
          </button>
        </div>

        {/* Primary Nav */}
        <nav className="flex-1 px-3 space-y-0.5" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeRoute === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[#F0F2F4] dark:bg-[#1E242E] text-[#111827] dark:text-[#F3F4F6] font-medium'
                    : 'text-[#525B69] dark:text-[#98A2B3] hover:text-[#111827] dark:hover:text-[#F3F4F6] hover:bg-[#F5F6F7] dark:hover:bg-[#1A2029]'
                }`}
                aria-current={active ? 'page' : undefined}
              >
                <Icon
                  className={`w-[18px] h-[18px] shrink-0 ${
                    active ? 'text-[#0F766E] dark:text-[#2DD4BF]' : ''
                  }`}
                />
                <span>{item.label}</span>
              </button>
            );
          })}

          <div className="pt-4 mt-4 border-t border-[#ECEDEF] dark:border-[#20262F]">
            <button
              type="button"
              onClick={() => onNavigate('settings')}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors whitespace-nowrap cursor-pointer ${
                activeRoute === 'settings'
                  ? 'bg-[#F0F2F4] dark:bg-[#1E242E] text-[#111827] dark:text-[#F3F4F6] font-medium'
                  : 'text-[#525B69] dark:text-[#98A2B3] hover:text-[#111827] dark:hover:text-[#F3F4F6] hover:bg-[#F5F6F7] dark:hover:bg-[#1A2029]'
              }`}
              aria-current={activeRoute === 'settings' ? 'page' : undefined}
            >
              <Settings
                className={`w-[18px] h-[18px] shrink-0 ${
                  activeRoute === 'settings' ? 'text-[#0F766E] dark:text-[#2DD4BF]' : ''
                }`}
              />
              <span>Settings</span>
            </button>
          </div>
        </nav>

        {/* Quiet Sidebar Summary Footer */}
        <div className="px-5 py-5 border-t border-[#ECEDEF] dark:border-[#20262F] space-y-3">
          <div>
            <div className="flex items-center justify-between text-xs text-[#525B69] dark:text-[#98A2B3] mb-1.5">
              <span>Today</span>
              <span className="font-mono tabular-nums">
                {todayCompleted}/{todayScheduled} · {todayRatio}%
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-[#EBEDF0] dark:bg-[#232933] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#0F766E] dark:bg-[#2DD4BF] transition-all duration-300"
                style={{ width: `${todayRatio}%` }}
              />
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={() => onNavigate('settings')}
              className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer group"
            >
              {avatarFailed ? (
                <span className="w-7 h-7 rounded-full bg-[#E5E7EB] dark:bg-[#262C36] text-[11px] font-semibold text-[#374151] dark:text-[#D1D5DB] flex items-center justify-center shrink-0">
                  {initials}
                </span>
              ) : (
                <img
                  src="/src/assets/images/cadence_profile_avatar_1797930818683.jpg"
                  alt={userName}
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarFailed(true)}
                  className="w-7 h-7 rounded-full object-cover shrink-0 bg-[#E5E7EB] dark:bg-[#262C36]"
                />
              )}
              <span className="text-xs font-medium text-[#374151] dark:text-[#D1D5DB] truncate group-hover:underline">
                {userName}
              </span>
            </button>
            <button
              type="button"
              onClick={onCycleTheme}
              className="text-xs text-[#525B69] dark:text-[#98A2B3] hover:text-[#111827] dark:hover:text-[#F3F4F6] whitespace-nowrap shrink-0 cursor-pointer"
              title="Switch theme"
            >
              {theme === 'light' ? 'Light' : theme === 'dark' ? 'Dark' : 'Auto'}
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile / Tablet Compact Top Bar (Aggregate sticky top+bottom <= 15% on 844px mobile) */}
      <div className="flex-1 flex flex-col lg:pl-60 xl:pl-64 min-w-0">
        <header className="lg:hidden sticky top-0 z-30 h-13 bg-white/90 dark:bg-[#13171D]/90 backdrop-blur-md border-b border-[#E5E7EB] dark:border-[#242A33] px-4 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="text-base font-semibold tracking-tight font-display text-[#111827] dark:text-[#F3F4F6] whitespace-nowrap shrink-0"
          >
            Cadence
          </button>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('settings')}
              aria-label="Settings"
              className={`min-h-[40px] min-w-[40px] rounded-lg flex items-center justify-center transition-colors ${
                activeRoute === 'settings'
                  ? 'text-[#0F766E] dark:text-[#2DD4BF] bg-[#F0F2F4] dark:bg-[#1E242E]'
                  : 'text-[#525B69] dark:text-[#98A2B3]'
              }`}
            >
              <Settings className="w-[18px] h-[18px]" />
            </button>
            <button
              type="button"
              onClick={onOpenNewHabit}
              className="h-9 px-3.5 rounded-lg bg-[#0F766E] dark:bg-[#2DD4BF] text-white dark:text-[#042F2E] text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New</span>
            </button>
          </div>
        </header>

        {/* Main Content Viewport */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-10 py-6 lg:py-10 pb-24 lg:pb-12">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar (5 evenly distributed destinations, compact height) */}
      <nav
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-[#13171D]/95 backdrop-blur-md border-t border-[#E5E7EB] dark:border-[#242A33] pb-safe"
        aria-label="Mobile navigation"
      >
        <div className="grid grid-cols-5 h-15">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeRoute === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`flex flex-col items-center justify-center min-h-[44px] gap-0.5 transition-colors ${
                  active
                    ? 'text-[#0F766E] dark:text-[#2DD4BF]'
                    : 'text-[#64748B] dark:text-[#8E98A8]'
                }`}
                aria-current={active ? 'page' : undefined}
              >
                <Icon className="w-[19px] h-[19px]" />
                <span className="text-[11px] font-medium whitespace-nowrap">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};
