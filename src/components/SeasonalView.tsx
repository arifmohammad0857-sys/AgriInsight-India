import React, { useMemo, useState } from 'react';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import type { AnalyticsData } from '../types/analytics';
import { formatCompactNumber, formatExactNumber } from '../utils/formatters';

interface SeasonalViewProps {
  analytics: AnalyticsData;
}

const SEASON_COLORS = ['#14532D', '#16A34A', '#0D9488', '#65A30D', '#CA8A04'];

export const SeasonalView: React.FC<SeasonalViewProps> = ({ analytics }) => {
  const seasons = analytics.seasonalSummary;
  const [selectedSeason, setSelectedSeason] = useState<string>(seasons[0]?.season || 'Kharif');
  const activeSeason = seasons.some((s) => s.season === selectedSeason)
    ? selectedSeason
    : seasons[0]?.season || '';

  const activeSeasonObj = useMemo(
    () => seasons.find((s) => s.season === activeSeason),
    [seasons, activeSeason]
  );

  const stateSeasonalBreakdown = useMemo(() => {
    const map = new Map<string, { state: string; production: number; area: number }>();
    for (const r of analytics.records) {
      if (r.Season !== activeSeason) continue;
      const entry = map.get(r.State) || { state: r.State, production: 0, area: 0 };
      entry.production += r.Production;
      entry.area += r.Area;
      map.set(r.State, entry);
    }
    return Array.from(map.values())
      .map((s) => ({
        ...s,
        avgYield: s.area > 0 ? Number((s.production / s.area).toFixed(2)) : 0,
      }))
      .sort((a, b) => b.production - a.production);
  }, [analytics.records, activeSeason]);

  const seasonNames = useMemo(() => seasons.map((s) => s.season), [seasons]);

  return (
    <div className="space-y-6">
      <section className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Seasonal Agriculture Analysis</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Compare Kharif, Rabi, Zaid, and Whole Year agricultural output, dominant seasonal crops, and regional patterns
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {seasons.map((s) => (
            <button
              key={s.season}
              type="button"
              onClick={() => setSelectedSeason(s.season)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                s.season === activeSeason
                  ? 'bg-[#14532D] text-white font-semibold'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {s.season}
            </button>
          ))}
        </div>
      </section>

      {/* Season KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {seasons.map((s) => (
          <div
            key={s.season}
            onClick={() => setSelectedSeason(s.season)}
            className={`rounded-xl p-4 border cursor-pointer transition-colors ${
              s.season === activeSeason
                ? 'bg-[#0B3322] text-white border-[#0B3322]'
                : 'bg-white text-slate-900 border-slate-200 hover:border-[#15803D]'
            }`}
          >
            <div className="flex items-center justify-between text-xs">
              <span className={s.season === activeSeason ? 'text-emerald-200' : 'text-slate-500'}>
                {s.season} Season
              </span>
              <span className="font-mono tabular-nums">{s.sharePercent}%</span>
            </div>
            <p className="text-xl font-bold mt-1 tabular-nums">{formatCompactNumber(s.totalProduction)} T</p>
            <p className={`text-xs mt-1 tabular-nums ${s.season === activeSeason ? 'text-emerald-100' : 'text-slate-500'}`}>
              {s.cropCount} crops · {s.stateCount} states · {s.avgYield.toFixed(2)} T/Ha
            </p>
          </div>
        ))}
      </section>

      {/* Seasonal Comparison Bar + Historical Seasonal Trends Line */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5">
          <h3 className="text-base font-semibold text-slate-900">Major Crops in {activeSeason}</h3>
          <p className="text-xs text-slate-500 mt-0.5 mb-4">Top contributing crops for selected season</p>
          <div className="h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={activeSeasonObj?.topCrops || []}
                layout="vertical"
                margin={{ top: 4, right: 20, left: 20, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                <XAxis
                  type="number"
                  tickFormatter={(v) => formatCompactNumber(Number(v))}
                  tick={{ fontSize: 11, fill: '#475569' }}
                />
                <YAxis type="category" dataKey="crop" width={95} tick={{ fontSize: 11, fill: '#1E293B' }} />
                <Tooltip
                  formatter={(value: unknown) => [`${formatExactNumber(Number(value))} Tonnes`, 'Production']}
                  contentStyle={{ borderRadius: '8px', borderColor: '#E2E8F0', fontSize: '12px' }}
                />
                <Bar dataKey="production" fill="#15803D" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5">
          <h3 className="text-base font-semibold text-slate-900">Historical Seasonal Production Trends</h3>
          <p className="text-xs text-slate-500 mt-0.5 mb-4">Year-by-year production volume across seasons</p>
          <div className="h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={analytics.seasonalTrends} margin={{ top: 8, right: 16, left: 0, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="year" tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis
                  tickFormatter={(v) => formatCompactNumber(Number(v))}
                  tick={{ fontSize: 11, fill: '#475569' }}
                  width={62}
                />
                <Tooltip
                  formatter={(value: unknown, name: unknown) => [`${formatExactNumber(Number(value))} T`, String(name)]}
                  contentStyle={{ borderRadius: '8px', borderColor: '#E2E8F0', fontSize: '12px' }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                {seasonNames.map((sn, idx) => (
                  <Line
                    key={sn}
                    type="monotone"
                    dataKey={sn}
                    stroke={SEASON_COLORS[idx % SEASON_COLORS.length]}
                    strokeWidth={2.2}
                    dot={{ r: 3 }}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* State-Wise Seasonal Performance Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h3 className="text-base font-semibold text-slate-900">State-Wise Performance in {activeSeason} Season</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Seasonal cultivation varies across climatic zones and irrigation availability; only states reporting {activeSeason} records are shown.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-2.5 px-4">Rank</th>
                <th className="py-2.5 px-4">State</th>
                <th className="py-2.5 px-4 text-right">Area (Ha)</th>
                <th className="py-2.5 px-4 text-right">Production (Tonnes)</th>
                <th className="py-2.5 px-4 text-right">Weighted Yield (T/Ha)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {stateSeasonalBreakdown.map((st, idx) => (
                <tr key={st.state} className="hover:bg-slate-50">
                  <td className="py-2.5 px-4 font-mono text-slate-500 tabular-nums">{idx + 1}</td>
                  <td className="py-2.5 px-4 font-medium text-slate-900">{st.state}</td>
                  <td className="py-2.5 px-4 text-right tabular-nums text-slate-600">{formatExactNumber(st.area)}</td>
                  <td className="py-2.5 px-4 text-right font-semibold tabular-nums text-slate-900">
                    {formatExactNumber(st.production)}
                  </td>
                  <td className="py-2.5 px-4 text-right font-semibold tabular-nums text-[#14532D]">
                    {st.avgYield.toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
