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
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { ArrowUpDown, Info, Search } from 'lucide-react';
import type { AnalyticsData } from '../types/analytics';
import { formatCompactNumber, formatExactNumber } from '../utils/formatters';

interface StateWiseViewProps {
  analytics: AnalyticsData;
}

const COLORS = ['#0B3322', '#14532D', '#15803D', '#22C55E', '#65A30D'];

export const StateWiseView: React.FC<StateWiseViewProps> = ({ analytics }) => {
  const states = analytics.filters.states;
  const [selectedState, setSelectedState] = useState<string>(states[0] || '');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortField, setSortField] = useState<'totalProduction' | 'totalArea' | 'avgYield' | 'index' | 'state'>('totalProduction');
  const [sortAsc, setSortAsc] = useState(false);

  const activeState = states.includes(selectedState) ? selectedState : states[0] || '';

  const stateRecords = useMemo(
    () => analytics.records.filter((r) => r.State === activeState),
    [analytics.records, activeState]
  );

  const stateKpi = useMemo(
    () => analytics.stateSummary.find((s) => s.state === activeState),
    [analytics.stateSummary, activeState]
  );

  const districtData = useMemo(() => {
    const map = new Map<string, { district: string; production: number; area: number }>();
    for (const r of stateRecords) {
      const prev = map.get(r.District) || { district: r.District, production: 0, area: 0 };
      prev.production += r.Production;
      prev.area += r.Area;
      map.set(r.District, prev);
    }
    return Array.from(map.values())
      .map((d) => ({
        ...d,
        yieldVal: d.area > 0 ? Number((d.production / d.area).toFixed(2)) : 0,
      }))
      .sort((a, b) => b.production - a.production);
  }, [stateRecords]);

  const top5CropsInState = useMemo(() => {
    const map = new Map<string, { crop: string; production: number; area: number }>();
    for (const r of stateRecords) {
      const prev = map.get(r.Crop) || { crop: r.Crop, production: 0, area: 0 };
      prev.production += r.Production;
      prev.area += r.Area;
      map.set(r.Crop, prev);
    }
    return Array.from(map.values())
      .map((c) => ({
        ...c,
        yieldVal: c.area > 0 ? Number((c.production / c.area).toFixed(2)) : 0,
      }))
      .sort((a, b) => b.production - a.production)
      .slice(0, 5);
  }, [stateRecords]);

  const stateYearlyTrend = useMemo(() => {
    const map = new Map<number, { year: number; production: number; area: number }>();
    for (const r of stateRecords) {
      const prev = map.get(r.Crop_Year) || { year: r.Crop_Year, production: 0, area: 0 };
      prev.production += r.Production;
      prev.area += r.Area;
      map.set(r.Crop_Year, prev);
    }
    return Array.from(map.values()).sort((a, b) => a.year - b.year);
  }, [stateRecords]);

  const sortedStates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = analytics.stateSummary.filter((s) => !q || s.state.toLowerCase().includes(q));
    return [...list].sort((a, b) => {
      if (sortField === 'state') {
        return sortAsc ? a.state.localeCompare(b.state) : b.state.localeCompare(a.state);
      }
      if (sortField === 'index') {
        const va = a.performanceIndex?.overall ?? 0;
        const vb = b.performanceIndex?.overall ?? 0;
        return sortAsc ? va - vb : vb - va;
      }
      return sortAsc ? a[sortField] - b[sortField] : b[sortField] - a[sortField];
    });
  }, [analytics.stateSummary, searchQuery, sortField, sortAsc]);

  const toggleSort = (field: typeof sortField) => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(false);
    }
  };

  if (states.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
        <p className="text-sm font-semibold text-slate-800">No state records available for the current filters.</p>
      </div>
    );
  }

  const perf = stateKpi?.performanceIndex;

  return (
    <div className="space-y-6">
      {/* State Selector Header */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">State Agricultural Performance &amp; Index</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Inspect district production, top 5 crops, historical output trends, and normalized State Performance Index
          </p>
        </div>

        <label className="flex items-center gap-2.5 text-xs font-medium text-slate-700">
          <span>Select Indian State</span>
          <select
            value={activeState}
            onChange={(e) => setSelectedState(e.target.value)}
            className="px-3.5 py-2 bg-white border border-slate-300 rounded-lg text-sm font-semibold text-[#14532D] focus:outline-none focus:ring-2 focus:ring-[#15803D]"
          >
            {states.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
      </section>

      {/* Selected State KPIs */}
      {stateKpi && (
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-[#0B3322] text-white rounded-xl p-4">
            <p className="text-xs text-emerald-200">Total Production ({activeState})</p>
            <p className="text-2xl font-bold mt-1 tabular-nums">{formatCompactNumber(stateKpi.totalProduction)}</p>
            <p className="text-xs text-emerald-100 mt-1 tabular-nums">
              {formatExactNumber(stateKpi.totalProduction)} Tonnes
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <p className="text-xs text-slate-500">Cultivated Area</p>
            <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
              {formatCompactNumber(stateKpi.totalArea)}
            </p>
            <p className="text-xs text-slate-500 mt-1 tabular-nums">{formatExactNumber(stateKpi.totalArea)} Hectares</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <p className="text-xs text-slate-500">Average Crop Yield</p>
            <p className="text-2xl font-bold text-[#14532D] mt-1 tabular-nums">{stateKpi.avgYield.toFixed(2)} T/Ha</p>
            <p className="text-xs text-slate-500 mt-1">
              {stateKpi.districtCount} districts · {stateKpi.cropCount} crops
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <p className="text-xs text-slate-500">State Performance Index</p>
            <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">{perf?.overall.toFixed(1)} / 100</p>
            <p className="text-xs text-slate-500 mt-1 tabular-nums">
              Period Growth: {stateKpi.productionGrowthPct !== null ? `${stateKpi.productionGrowthPct > 0 ? '+' : ''}${stateKpi.productionGrowthPct}%` : 'N/A'}
            </p>
          </div>
        </section>
      )}

      {/* State Performance Index Breakdown */}
      {perf && (
        <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                State Agricultural Performance Index Breakdown — {activeState}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Composite normalized index: Production (35%) + Yield (30%) + Growth (20%) + Crop Diversity (15%)
              </p>
            </div>
            <div className="text-right">
              <span className="text-xs text-slate-500">Composite Score</span>
              <p className="text-xl font-bold text-[#14532D] tabular-nums">{perf.overall.toFixed(1)} / 100</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Production Performance (35%)', score: perf.productionScore },
              { label: 'Yield Performance (30%)', score: perf.yieldScore },
              { label: 'Production Growth (20%)', score: perf.growthScore },
              { label: 'Crop Diversity (15%)', score: perf.diversityScore },
            ].map((comp) => (
              <div key={comp.label} className="bg-[#F8FAF9] border border-slate-200 rounded-lg p-3.5 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-700">{comp.label}</span>
                  <span className="font-mono font-semibold text-[#14532D] tabular-nums">{comp.score.toFixed(1)}</span>
                </div>
                <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                  <div className="h-full bg-[#15803D]" style={{ width: `${Math.min(100, comp.score)}%` }} />
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-start gap-2 text-[11px] text-slate-600 bg-slate-50 border border-slate-200 rounded-lg p-3">
            <Info className="w-4 h-4 text-[#15803D] shrink-0 mt-0.5" />
            <span>
              Academic Disclaimer: The State Agricultural Performance Index is an analytical project index normalized across states present in the active dataset. It is intended for educational Big Data comparison and is not an official Government of India agricultural ranking.
            </span>
          </div>
        </section>
      )}

      {/* District Horizontal Bar + Top 5 Crops + State Historical Trend */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-slate-900">District-Wise Production</h3>
          <p className="text-xs text-slate-500 mt-0.5 mb-3">Top districts in {activeState}</p>
          <div className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={districtData} layout="vertical" margin={{ top: 4, right: 16, left: 16, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                <XAxis type="number" tickFormatter={(v) => formatCompactNumber(Number(v))} tick={{ fontSize: 10, fill: '#475569' }} />
                <YAxis type="category" dataKey="district" width={100} tick={{ fontSize: 11, fill: '#1E293B' }} />
                <Tooltip
                  formatter={(value: unknown) => [`${formatExactNumber(Number(value))} T`, 'Production']}
                  contentStyle={{ borderRadius: '8px', borderColor: '#E2E8F0', fontSize: '12px' }}
                />
                <Bar dataKey="production" fill="#15803D" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-slate-900">Top 5 Crops in {activeState}</h3>
          <p className="text-xs text-slate-500 mt-0.5 mb-3">Crop share &amp; productivity</p>
          <div className="h-[170px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={top5CropsInState} dataKey="production" nameKey="crop" cx="50%" cy="50%" innerRadius={40} outerRadius={68} paddingAngle={2}>
                  {top5CropsInState.map((c, idx) => (
                    <Cell key={c.crop} fill={COLORS[idx % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value: unknown) => [`${formatExactNumber(Number(value))} T`, 'Production']}
                  contentStyle={{ borderRadius: '8px', borderColor: '#E2E8F0', fontSize: '12px' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 space-y-1.5">
            {top5CropsInState.map((c, idx) => (
              <div key={c.crop} className="flex items-center justify-between text-xs border-b border-slate-100 pb-1 last:border-b-0">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: COLORS[idx % COLORS.length] }} />
                  <span className="font-medium text-slate-800">{c.crop}</span>
                </div>
                <span className="text-slate-600 tabular-nums">
                  {formatCompactNumber(c.production)} T · {c.yieldVal.toFixed(2)} T/Ha
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-slate-900">Historical Trend — {activeState}</h3>
          <p className="text-xs text-slate-500 mt-0.5 mb-3">Multi-year output trajectory</p>
          <div className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={stateYearlyTrend} margin={{ top: 8, right: 12, left: 0, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="year" tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis tickFormatter={(v) => formatCompactNumber(Number(v))} tick={{ fontSize: 10, fill: '#475569' }} width={52} />
                <Tooltip
                  formatter={(value: unknown) => [`${formatExactNumber(Number(value))} T`, 'Production']}
                  contentStyle={{ borderRadius: '8px', borderColor: '#E2E8F0', fontSize: '12px' }}
                />
                <Line type="monotone" dataKey="production" stroke="#0B3322" strokeWidth={2.4} dot={{ r: 4, fill: '#15803D' }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* All-India State Ranking Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900">All-India State Performance Ranking</h3>
            <p className="text-xs text-slate-500 mt-0.5">Click any row to inspect that state</p>
          </div>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search state..."
              className="pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#15803D]"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-2.5 px-4">Rank</th>
                <th className="py-2.5 px-4">
                  <button type="button" onClick={() => toggleSort('state')} className="inline-flex items-center gap-1 cursor-pointer">
                    State <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-2.5 px-4 text-right">Districts</th>
                <th className="py-2.5 px-4 text-right">
                  <button type="button" onClick={() => toggleSort('totalArea')} className="inline-flex items-center gap-1 cursor-pointer">
                    Area (Ha) <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-2.5 px-4 text-right">
                  <button type="button" onClick={() => toggleSort('totalProduction')} className="inline-flex items-center gap-1 cursor-pointer">
                    Production (T) <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-2.5 px-4 text-right">
                  <button type="button" onClick={() => toggleSort('avgYield')} className="inline-flex items-center gap-1 cursor-pointer">
                    Yield (T/Ha) <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-2.5 px-4 text-right">Growth</th>
                <th className="py-2.5 px-4 text-right">
                  <button type="button" onClick={() => toggleSort('index')} className="inline-flex items-center gap-1 cursor-pointer">
                    Perf. Index <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {sortedStates.map((st, idx) => (
                <tr
                  key={st.state}
                  onClick={() => setSelectedState(st.state)}
                  className={`cursor-pointer transition-colors ${
                    st.state === activeState ? 'bg-emerald-50/70' : 'hover:bg-slate-50'
                  }`}
                >
                  <td className="py-2.5 px-4 font-mono text-slate-500 tabular-nums">{idx + 1}</td>
                  <td className="py-2.5 px-4 font-semibold text-slate-900">{st.state}</td>
                  <td className="py-2.5 px-4 text-right tabular-nums text-slate-600">{st.districtCount}</td>
                  <td className="py-2.5 px-4 text-right tabular-nums text-slate-600">{formatExactNumber(st.totalArea)}</td>
                  <td className="py-2.5 px-4 text-right font-semibold tabular-nums text-slate-900">
                    {formatExactNumber(st.totalProduction)}
                  </td>
                  <td className="py-2.5 px-4 text-right tabular-nums text-[#14532D] font-medium">
                    {st.avgYield.toFixed(2)}
                  </td>
                  <td
                    className={`py-2.5 px-4 text-right font-medium tabular-nums ${
                      st.productionGrowthPct === null
                        ? 'text-slate-400'
                        : st.productionGrowthPct >= 0
                        ? 'text-emerald-700'
                        : 'text-red-600'
                    }`}
                  >
                    {st.productionGrowthPct === null
                      ? 'N/A'
                      : `${st.productionGrowthPct >= 0 ? '+' : ''}${st.productionGrowthPct.toFixed(1)}%`}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono font-semibold tabular-nums text-[#14532D]">
                    {st.performanceIndex?.overall.toFixed(1) ?? '—'}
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
