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

interface CropWiseViewProps {
  analytics: AnalyticsData;
}

export const CropWiseView: React.FC<CropWiseViewProps> = ({ analytics }) => {
  const crops = analytics.filters.crops;
  const [selectedCrop, setSelectedCrop] = useState<string>(crops[0] || '');
  const activeCrop = crops.includes(selectedCrop) ? selectedCrop : crops[0] || '';

  const cropSummary = useMemo(
    () => analytics.cropSummary.find((c) => c.crop === activeCrop),
    [analytics.cropSummary, activeCrop]
  );

  const stateComparison = useMemo(() => {
    const map = new Map<string, { state: string; production: number; area: number }>();
    for (const r of analytics.records) {
      if (r.Crop !== activeCrop) continue;
      const prev = map.get(r.State) || { state: r.State, production: 0, area: 0 };
      prev.production += r.Production;
      prev.area += r.Area;
      map.set(r.State, prev);
    }
    return Array.from(map.values())
      .map((s) => ({
        ...s,
        yieldVal: s.area > 0 ? Number((s.production / s.area).toFixed(2)) : 0,
      }))
      .sort((a, b) => b.production - a.production);
  }, [analytics.records, activeCrop]);

  const lowYieldingRegions = useMemo(() => {
    const map = new Map<string, { region: string; production: number; area: number }>();
    for (const r of analytics.records) {
      if (r.Crop !== activeCrop) continue;
      const key = `${r.District}, ${r.State}`;
      const prev = map.get(key) || { region: key, production: 0, area: 0 };
      prev.production += r.Production;
      prev.area += r.Area;
      map.set(key, prev);
    }
    return Array.from(map.values())
      .map((d) => ({
        ...d,
        yieldVal: d.area > 0 ? Number((d.production / d.area).toFixed(2)) : 0,
      }))
      .sort((a, b) => a.yieldVal - b.yieldVal);
  }, [analytics.records, activeCrop]);

  const cropYearlyHistory = useMemo(() => {
    const map = new Map<number, { year: number; production: number; area: number }>();
    for (const r of analytics.records) {
      if (r.Crop !== activeCrop) continue;
      const prev = map.get(r.Crop_Year) || { year: r.Crop_Year, production: 0, area: 0 };
      prev.production += r.Production;
      prev.area += r.Area;
      map.set(r.Crop_Year, prev);
    }
    return Array.from(map.values())
      .map((y) => ({
        ...y,
        avgYield: y.area > 0 ? Number((y.production / y.area).toFixed(2)) : 0,
      }))
      .sort((a, b) => a.year - b.year);
  }, [analytics.records, activeCrop]);

  const growthDecomposition = useMemo(
    () =>
      analytics.cropSummary
        .filter((c) => c.productionGrowthPct !== null)
        .map((c) => ({
          crop: c.crop,
          productionGrowth: c.productionGrowthPct ?? 0,
          areaGrowth: c.areaGrowthPct ?? 0,
          yieldGrowth: c.yieldGrowthPct ?? 0,
        })),
    [analytics.cropSummary]
  );

  if (crops.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
        <p className="text-sm font-semibold text-slate-800">No crop records available.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Crop Selector */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Crop Productivity &amp; Growth Analysis</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Evaluate yield efficiency, top producing states, low-yielding districts, and Area vs. Yield growth drivers
            </p>
          </div>
          <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
            <span>Select Crop</span>
            <select
              value={activeCrop}
              onChange={(e) => setSelectedCrop(e.target.value)}
              className="px-3.5 py-2 bg-white border border-slate-300 rounded-lg text-sm font-semibold text-[#14532D]"
            >
              {crops.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {crops.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setSelectedCrop(c)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                c === activeCrop
                  ? 'bg-[#14532D] text-white font-semibold'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </section>

      {/* Crop KPIs */}
      {cropSummary && (
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-[#0B3322] text-white rounded-xl p-4">
            <p className="text-xs text-emerald-200">Total Production ({activeCrop})</p>
            <p className="text-2xl font-bold mt-1 tabular-nums">{formatCompactNumber(cropSummary.totalProduction)}</p>
            <p className="text-xs text-emerald-100 mt-1 tabular-nums">
              {cropSummary.sharePercent}% share of national output
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <p className="text-xs text-slate-500">Cultivated Area</p>
            <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
              {formatCompactNumber(cropSummary.totalArea)}
            </p>
            <p className="text-xs text-slate-500 mt-1 tabular-nums">{formatExactNumber(cropSummary.totalArea)} Ha</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <p className="text-xs text-slate-500">Weighted Average Yield</p>
            <p className="text-2xl font-bold text-[#14532D] mt-1 tabular-nums">{cropSummary.avgYield.toFixed(2)} T/Ha</p>
            <p className="text-xs text-slate-500 mt-1">{cropSummary.stateCount} producing states</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <p className="text-xs text-slate-500">Production / Area / Yield Growth</p>
            <p className="text-base font-bold text-slate-900 mt-1.5 tabular-nums">
              {cropSummary.productionGrowthPct !== null ? `${cropSummary.productionGrowthPct > 0 ? '+' : ''}${cropSummary.productionGrowthPct}%` : 'N/A'}
            </p>
            <p className="text-xs text-slate-500 mt-1 tabular-nums">
              Area: {cropSummary.areaGrowthPct !== null ? `${cropSummary.areaGrowthPct > 0 ? '+' : ''}${cropSummary.areaGrowthPct}%` : 'N/A'} · Yield:{' '}
              {cropSummary.yieldGrowthPct !== null ? `${cropSummary.yieldGrowthPct > 0 ? '+' : ''}${cropSummary.yieldGrowthPct}%` : 'N/A'}
            </p>
          </div>
        </section>
      )}

      {/* Top States Bar + Historical Production Line */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-5">
          <h3 className="text-base font-semibold text-slate-900">Top Producing States for {activeCrop}</h3>
          <p className="text-xs text-slate-500 mt-0.5 mb-4">State-wise total production (Tonnes)</p>
          <div className="h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stateComparison.slice(0, 10)} layout="vertical" margin={{ top: 4, right: 20, left: 24, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                <XAxis type="number" tickFormatter={(v) => formatCompactNumber(Number(v))} tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis type="category" dataKey="state" width={115} tick={{ fontSize: 11, fill: '#1E293B' }} />
                <Tooltip
                  formatter={(value: unknown) => [`${formatExactNumber(Number(value))} T`, 'Production']}
                  contentStyle={{ borderRadius: '8px', borderColor: '#E2E8F0', fontSize: '12px' }}
                />
                <Bar dataKey="production" fill="#15803D" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-5">
          <h3 className="text-base font-semibold text-slate-900">Historical Output &amp; Yield Trend — {activeCrop}</h3>
          <p className="text-xs text-slate-500 mt-0.5 mb-4">Annual production trajectory across observed years</p>
          <div className="h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={cropYearlyHistory} margin={{ top: 8, right: 16, left: 0, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="year" tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis tickFormatter={(v) => formatCompactNumber(Number(v))} tick={{ fontSize: 11, fill: '#475569' }} width={58} />
                <Tooltip
                  formatter={(value: unknown) => [`${formatExactNumber(Number(value))} T`, 'Production']}
                  contentStyle={{ borderRadius: '8px', borderColor: '#E2E8F0', fontSize: '12px' }}
                />
                <Line type="monotone" dataKey="production" stroke="#14532D" strokeWidth={2.5} dot={{ r: 4, fill: '#15803D' }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Area vs Yield vs Production Growth Comparison Across All Crops */}
      <section className="bg-white border border-slate-200 rounded-xl p-5">
        <h3 className="text-base font-semibold text-slate-900">Area Growth vs. Yield Growth vs. Production Growth (%)</h3>
        <p className="text-xs text-slate-500 mt-0.5 mb-4">
          Compares percentage change from earliest to latest observed year to identify whether output gains stem from cultivated area expansion or yield efficiency
        </p>
        <div className="h-[290px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={growthDecomposition} margin={{ top: 8, right: 16, left: 0, bottom: 24 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
              <XAxis dataKey="crop" tick={{ fontSize: 11, fill: '#475569' }} interval={0} angle={-15} textAnchor="end" height={44} />
              <YAxis tickFormatter={(v) => `${v}%`} tick={{ fontSize: 11, fill: '#475569' }} width={48} />
              <Tooltip
                formatter={(value: unknown, name: unknown) => [`${Number(value).toFixed(2)}%`, String(name)]}
                contentStyle={{ borderRadius: '8px', borderColor: '#E2E8F0', fontSize: '12px' }}
              />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              <Bar dataKey="productionGrowth" name="Production Growth %" fill="#0B3322" radius={[3, 3, 0, 0]} />
              <Bar dataKey="areaGrowth" name="Area Growth %" fill="#16A34A" radius={[3, 3, 0, 0]} />
              <Bar dataKey="yieldGrowth" name="Yield Growth %" fill="#84CC16" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* State Efficiency Table + Low-Yielding Regions */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h3 className="text-base font-semibold text-slate-900">State-Wise Efficiency — {activeCrop}</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-2.5 px-4">Rank</th>
                  <th className="py-2.5 px-4">State</th>
                  <th className="py-2.5 px-4 text-right">Area (Ha)</th>
                  <th className="py-2.5 px-4 text-right">Production (T)</th>
                  <th className="py-2.5 px-4 text-right">Yield (T/Ha)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {stateComparison.map((s, idx) => (
                  <tr key={s.state} className="hover:bg-slate-50">
                    <td className="py-2 px-4 font-mono text-slate-500 tabular-nums">{idx + 1}</td>
                    <td className="py-2 px-4 font-medium text-slate-900">{s.state}</td>
                    <td className="py-2 px-4 text-right tabular-nums text-slate-600">{formatExactNumber(s.area)}</td>
                    <td className="py-2 px-4 text-right font-semibold tabular-nums text-slate-900">
                      {formatExactNumber(s.production)}
                    </td>
                    <td className="py-2 px-4 text-right font-semibold tabular-nums text-[#14532D]">
                      {s.yieldVal.toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h3 className="text-base font-semibold text-slate-900">Low-Yielding Districts — {activeCrop}</h3>
            <p className="text-xs text-slate-500 mt-0.5">Districts with lowest observed productivity (Tonnes/Ha)</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-2.5 px-4">District, State</th>
                  <th className="py-2.5 px-4 text-right">Area (Ha)</th>
                  <th className="py-2.5 px-4 text-right">Yield (T/Ha)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {lowYieldingRegions.slice(0, 8).map((d) => (
                  <tr key={d.region} className="hover:bg-slate-50">
                    <td className="py-2 px-4 font-medium text-slate-900">{d.region}</td>
                    <td className="py-2 px-4 text-right tabular-nums text-slate-600">{formatCompactNumber(d.area)}</td>
                    <td className="py-2 px-4 text-right font-mono font-semibold tabular-nums text-amber-700">
                      {d.yieldVal.toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
};
