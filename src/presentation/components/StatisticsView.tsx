import React, { useMemo, useState } from 'react';
import { Award } from 'lucide-react';
import {
  Achievement,
  CompletionRecord,
  Habit,
  StatisticsCache,
} from '../../domain/models/entities';
import {
  getDailySeries,
  getHabitStreak,
  getTodayKey,
  getWeekdayConsistency,
} from '../../domain/usecases/habitMetrics';

interface StatisticsViewProps {
  habits: Habit[];
  completionMap: Map<string, CompletionRecord>;
  stats: StatisticsCache;
  achievements: Achievement[];
  weekStartsOn: 0 | 1;
}

type RangeDays = 7 | 30 | 90;

export const StatisticsView: React.FC<StatisticsViewProps> = ({
  habits,
  completionMap,
  stats,
  achievements,
  weekStartsOn,
}) => {
  const [range, setRange] = useState<RangeDays>(30);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const activeHabits = useMemo(
    () => habits.filter((h) => !h.archived),
    [habits]
  );

  const series = useMemo(
    () => getDailySeries(activeHabits, completionMap, range),
    [activeHabits, completionMap, range]
  );

  const weekdayStats = useMemo(
    () => getWeekdayConsistency(activeHabits, completionMap, range, weekStartsOn),
    [activeHabits, completionMap, range, weekStartsOn]
  );

  const habitLeaderboard = useMemo(() => {
    const today = getTodayKey();
    return activeHabits
      .map((h) => {
        const streak = getHabitStreak(h, completionMap, today);
        const hSeries = getDailySeries([h], completionMap, range, today);
        const schedDays = hSeries.filter((p) => p.scheduled > 0);
        const avgRate =
          schedDays.length > 0
            ? Math.round(schedDays.reduce((acc, p) => acc + p.rate, 0) / schedDays.length)
            : 0;
        return {
          habit: h,
          currentStreak: streak.current,
          longestStreak: streak.longest,
          rate: avgRate,
        };
      })
      .sort((a, b) => b.rate - a.rate || b.currentStreak - a.currentStreak);
  }, [activeHabits, completionMap, range]);

  const rangeRate =
    range === 7
      ? stats.completionRate7d
      : range === 30
        ? stats.completionRate30d
        : stats.completionRate90d;

  const unlockedCount = achievements.filter((a) => a.unlocked).length;

  // Chart SVG dimensions
  const W = 720;
  const H = 220;
  const padL = 36;
  const padR = 12;
  const padT = 16;
  const padB = 28;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const coords = useMemo(() => {
    if (series.length === 0) return [];
    const step = series.length > 1 ? plotW / (series.length - 1) : 0;
    return series.map((pt, i) => ({
      x: padL + i * step,
      y: padT + plotH - (pt.rate / 100) * plotH,
      pt,
    }));
  }, [series, plotW, plotH]);

  const linePath = useMemo(() => {
    if (coords.length === 0) return '';
    return coords
      .map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
      .join(' ');
  }, [coords]);

  const areaPath = useMemo(() => {
    if (coords.length === 0) return '';
    const last = coords[coords.length - 1];
    const first = coords[0];
    return `${linePath} L ${last.x.toFixed(1)} ${(padT + plotH).toFixed(1)} L ${first.x.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`;
  }, [coords, linePath, plotH]);

  const hovered = hoveredIdx !== null ? coords[hoveredIdx] : null;

  return (
    <div className="space-y-8 animate-settle">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#111827] dark:text-[#F3F4F6]">
            Statistics
          </h1>
          <p className="mt-1 text-sm text-[#525B69] dark:text-[#98A2B3]">
            Track long-term trends, day-of-week patterns, and consistency milestones.
          </p>
        </div>

        <div className="inline-flex items-center p-1 rounded-xl bg-[#ECEEF1] dark:bg-[#171C24] self-start sm:self-auto">
          {([7, 30, 90] as RangeDays[]).map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => {
                setRange(d);
                setHoveredIdx(null);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                range === d
                  ? 'bg-white dark:bg-[#252C38] text-[#111827] dark:text-[#F3F4F6] shadow-xs'
                  : 'text-[#525B69] dark:text-[#98A2B3] hover:text-[#111827] dark:hover:text-[#F3F4F6]'
              }`}
            >
              {d} Days
            </button>
          ))}
        </div>
      </div>

      {/* KPI Summary Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 border-b border-[#E5E7EB] dark:border-[#242A33] pb-6">
        <div>
          <div className="text-xs text-[#525B69] dark:text-[#98A2B3]">
            {range}-day completion
          </div>
          <div className="mt-1 text-2xl sm:text-3xl font-semibold font-mono tabular-nums text-[#111827] dark:text-[#F3F4F6]">
            {rangeRate}%
          </div>
        </div>
        <div>
          <div className="text-xs text-[#525B69] dark:text-[#98A2B3]">
            Total check-ins
          </div>
          <div className="mt-1 text-2xl sm:text-3xl font-semibold font-mono tabular-nums text-[#111827] dark:text-[#F3F4F6]">
            {stats.totalCompletions}
          </div>
        </div>
        <div>
          <div className="text-xs text-[#525B69] dark:text-[#98A2B3]">
            Longest streak
          </div>
          <div className="mt-1 text-2xl sm:text-3xl font-semibold font-mono tabular-nums text-[#111827] dark:text-[#F3F4F6]">
            {stats.longestGlobalStreak}d
          </div>
        </div>
        <div>
          <div className="text-xs text-[#525B69] dark:text-[#98A2B3]">
            Achievements
          </div>
          <div className="mt-1 text-2xl sm:text-3xl font-semibold font-mono tabular-nums text-[#111827] dark:text-[#F3F4F6]">
            {unlockedCount}/{achievements.length}
          </div>
        </div>
      </section>

      {/* Completion Trend Chart */}
      <section className="rounded-2xl bg-white dark:bg-[#151920] border border-[#E5E7EB] dark:border-[#242A33] p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-[#111827] dark:text-[#F3F4F6]">
            Daily Completion Rate
          </h2>
          <div className="text-xs font-mono tabular-nums text-[#525B69] dark:text-[#98A2B3] h-4">
            {hovered
              ? `${hovered.pt.label}: ${hovered.pt.completed}/${hovered.pt.scheduled} (${hovered.pt.rate}%)`
              : `Last ${range} days`}
          </div>
        </div>

        <div className="w-full overflow-x-auto">
          <svg
            viewBox={`0 0 ${W} ${H}`}
            className="w-full min-w-[460px] h-auto text-[#111827] dark:text-[#F3F4F6]"
            role="img"
            aria-label={`Daily completion rate trend over the last ${range} days`}
            onMouseLeave={() => setHoveredIdx(null)}
          >
            <defs>
              <linearGradient id="cadenceAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#14B8A6" stopOpacity="0.26" />
                <stop offset="100%" stopColor="#14B8A6" stopOpacity="0.01" />
              </linearGradient>
            </defs>

            {/* Horizontal Gridlines */}
            {[0, 25, 50, 75, 100].map((val) => {
              const y = padT + plotH - (val / 100) * plotH;
              return (
                <g key={val}>
                  <line
                    x1={padL}
                    x2={W - padR}
                    y1={y}
                    y2={y}
                    stroke="currentColor"
                    strokeOpacity={0.09}
                    strokeWidth={1}
                  />
                  <text
                    x={padL - 8}
                    y={y + 3.5}
                    textAnchor="end"
                    fontSize={10}
                    fill="currentColor"
                    opacity={0.5}
                    className="font-mono tabular-nums"
                  >
                    {val}%
                  </text>
                </g>
              );
            })}

            {areaPath && (
              <path d={areaPath} fill="url(#cadenceAreaGrad)" />
            )}

            {linePath && (
              <path
                d={linePath}
                fill="none"
                stroke="#0F766E"
                className="dark:stroke-[#2DD4BF]"
                strokeWidth={2}
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            )}

            {/* Hover crosshair & dot */}
            {hovered && (
              <g>
                <line
                  x1={hovered.x}
                  x2={hovered.x}
                  y1={padT}
                  y2={padT + plotH}
                  stroke="currentColor"
                  strokeOpacity={0.2}
                  strokeDasharray="3 3"
                />
                <circle
                  cx={hovered.x}
                  cy={hovered.y}
                  r={4.5}
                  fill="#0F766E"
                  className="dark:fill-[#2DD4BF]"
                />
              </g>
            )}

            {/* X-axis tick labels */}
            {coords.length > 0 &&
              [0, Math.floor((coords.length - 1) / 2), coords.length - 1]
                .filter((v, idx, arr) => arr.indexOf(v) === idx)
                .map((idx) => (
                  <text
                    key={idx}
                    x={coords[idx].x}
                    y={H - 8}
                    textAnchor={
                      idx === 0
                        ? 'start'
                        : idx === coords.length - 1
                          ? 'end'
                          : 'middle'
                    }
                    fontSize={10}
                    fill="currentColor"
                    opacity={0.55}
                    className="font-mono tabular-nums"
                  >
                    {coords[idx].pt.label}
                  </text>
                ))}

            {/* Hit areas for hover/touch/keyboard inspection */}
            {coords.map((c, i) => {
              const hitW = series.length > 1 ? plotW / (series.length - 1) : plotW;
              return (
                <rect
                  key={c.pt.date}
                  x={c.x - hitW / 2}
                  y={padT}
                  width={Math.max(8, hitW)}
                  height={plotH}
                  fill="transparent"
                  role="button"
                  tabIndex={0}
                  aria-label={`${c.pt.label}: ${c.pt.completed} of ${c.pt.scheduled} completed (${c.pt.rate}%)`}
                  onMouseEnter={() => setHoveredIdx(i)}
                  onClick={() => setHoveredIdx(i)}
                  onFocus={() => setHoveredIdx(i)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setHoveredIdx(i);
                    }
                  }}
                />
              );
            })}
          </svg>
        </div>
      </section>

      {/* Weekday Pattern & Category Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-2xl bg-white dark:bg-[#151920] border border-[#E5E7EB] dark:border-[#242A33] p-6 space-y-5">
          <h2 className="text-base font-semibold text-[#111827] dark:text-[#F3F4F6]">
            By Day of Week
          </h2>
          <div className="grid grid-cols-7 gap-3 items-end h-40 pt-4">
            {weekdayStats.map((day) => (
              <div
                key={day.dayLabel}
                className="flex flex-col items-center justify-end h-full gap-2"
              >
                <span className="text-[11px] font-mono tabular-nums text-[#525B69] dark:text-[#98A2B3]">
                  {day.rate}%
                </span>
                <div className="w-full max-w-[36px] flex-1 bg-[#EBEDF0] dark:bg-[#232933] rounded-lg flex items-end overflow-hidden">
                  <div
                    className="w-full rounded-lg bg-[#0F766E] dark:bg-[#2DD4BF] transition-all duration-300"
                    style={{ height: `${Math.max(day.rate > 0 ? 4 : 0, day.rate)}%` }}
                  />
                </div>
                <span className="text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">
                  {day.dayLabel}
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-2xl bg-white dark:bg-[#151920] border border-[#E5E7EB] dark:border-[#242A33] p-6 space-y-5">
          <h2 className="text-base font-semibold text-[#111827] dark:text-[#F3F4F6]">
            By Category (30 days)
          </h2>
          {stats.categoryBreakdown.length === 0 ? (
            <p className="text-sm text-[#6B7280] dark:text-[#8E98A8]">
              Add active habits to see category completion breakdowns.
            </p>
          ) : (
            <div className="space-y-4">
              {stats.categoryBreakdown.map((cat) => (
                <div key={cat.categoryId} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-[#111827] dark:text-[#F3F4F6]">
                      {cat.categoryName}
                    </span>
                    <span className="text-xs font-mono tabular-nums text-[#525B69] dark:text-[#98A2B3]">
                      {cat.completed}/{cat.scheduled} · {cat.rate}%
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[#EBEDF0] dark:bg-[#232933] overflow-hidden">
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
          )}
        </section>
      </div>

      {/* Per-Habit Consistency Table */}
      <section className="rounded-2xl bg-white dark:bg-[#151920] border border-[#E5E7EB] dark:border-[#242A33] overflow-hidden">
        <div className="px-6 py-4 border-b border-[#ECEDEF] dark:border-[#212731]">
          <h2 className="text-base font-semibold text-[#111827] dark:text-[#F3F4F6]">
            Habit Consistency ({range} days)
          </h2>
        </div>
        {habitLeaderboard.length === 0 ? (
          <div className="p-6 text-sm text-[#6B7280] dark:text-[#8E98A8]">
            No active habits to summarize yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#ECEDEF] dark:border-[#212731] text-xs font-medium text-[#6B7280] dark:text-[#8E98A8]">
                  <th className="py-3 pl-6 pr-4">Habit</th>
                  <th className="py-3 px-4 text-right">Current streak</th>
                  <th className="py-3 px-4 text-right">Best streak</th>
                  <th className="py-3 pl-4 pr-6 text-right">Completion rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECEDEF] dark:divide-[#212731]">
                {habitLeaderboard.map((row) => (
                  <tr key={row.habit.id}>
                    <td className="py-3.5 pl-6 pr-4 text-sm font-medium text-[#111827] dark:text-[#F3F4F6]">
                      {row.habit.title}
                    </td>
                    <td className="py-3.5 px-4 text-right text-sm font-mono tabular-nums text-[#374151] dark:text-[#D1D5DB]">
                      {row.currentStreak}d
                    </td>
                    <td className="py-3.5 px-4 text-right text-sm font-mono tabular-nums text-[#525B69] dark:text-[#98A2B3]">
                      {row.longestStreak}d
                    </td>
                    <td className="py-3.5 pl-4 pr-6 text-right">
                      <div className="inline-flex items-center justify-end gap-3">
                        <div className="w-20 h-1.5 rounded-full bg-[#EBEDF0] dark:bg-[#232933] overflow-hidden hidden sm:block">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${row.rate}%`,
                              backgroundColor: row.habit.color,
                            }}
                          />
                        </div>
                        <span className="text-sm font-mono tabular-nums font-medium text-[#111827] dark:text-[#F3F4F6] w-10 text-right">
                          {row.rate}%
                        </span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Achievements */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between">
          <h2 className="text-base font-semibold text-[#111827] dark:text-[#F3F4F6]">
            Achievements
          </h2>
          <span className="text-xs font-mono tabular-nums text-[#6B7280] dark:text-[#8E98A8]">
            {unlockedCount} of {achievements.length} unlocked
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {achievements.map((ach) => {
            const pct = Math.min(100, Math.round((ach.progress / ach.target) * 100));
            return (
              <div
                key={ach.id}
                className={`rounded-2xl border p-5 flex flex-col justify-between gap-4 transition-colors ${
                  ach.unlocked
                    ? 'bg-white dark:bg-[#151920] border-[#E5E7EB] dark:border-[#242A33]'
                    : 'bg-[#F9FAFB] dark:bg-[#11151B] border-[#ECEDEF] dark:border-[#1E242E] opacity-80'
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <Award
                      className={`w-4 h-4 shrink-0 ${
                        ach.unlocked
                          ? 'text-[#0F766E] dark:text-[#2DD4BF]'
                          : 'text-[#9CA3AF] dark:text-[#4B5563]'
                      }`}
                    />
                    <span
                      className={`text-xs font-mono tabular-nums ${
                        ach.unlocked
                          ? 'text-[#0F766E] dark:text-[#2DD4BF] font-medium'
                          : 'text-[#6B7280] dark:text-[#8E98A8]'
                      }`}
                    >
                      {ach.unlockedLabel}
                    </span>
                  </div>
                  <h3 className="text-sm font-semibold text-[#111827] dark:text-[#F3F4F6] pt-1">
                    {ach.title}
                  </h3>
                  <p className="text-xs text-[#525B69] dark:text-[#98A2B3] leading-relaxed">
                    {ach.description}
                  </p>
                </div>

                <div className="h-1.5 rounded-full bg-[#EBEDF0] dark:bg-[#232933] overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      ach.unlocked
                        ? 'bg-[#0F766E] dark:bg-[#2DD4BF]'
                        : 'bg-[#94A3B8] dark:bg-[#475569]'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
