import React, { useMemo } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { Info } from 'lucide-react';
import type { AnalyticsData } from '../types/analytics';

interface DiversificationViewProps {
  analytics: AnalyticsData;
}

export const DiversificationView: React.FC<DiversificationViewProps> = ({ analytics }) => {
  const byShannon = useMemo(
    () => [...analytics.stateSummary].sort((a, b) => b.shannonIndex - a.shannonIndex),
    [analytics.stateSummary]
  );

  const byHhiDesc = useMemo(
    () => [...analytics.stateSummary].sort((a, b) => b.hhi - a.hhi),
    [analytics.stateSummary]
  );

  const mostDiversified = byShannon[0];
  const mostConcentrated = byHhiDesc[0];

  const getHeatColor = (pct: number) => {
    if (pct >= 70) return 'bg-[#0B3322] text-white';
    if (pct >= 40) return 'bg-[#14532D] text-white';
    if (pct >= 20) return 'bg-[#16A34A] text-white';
    if (pct >= 5) return 'bg-emerald-100 text-emerald-950';
    if (pct > 0) return 'bg-emerald-50 text-slate-700';
    return 'bg-slate-50 text-slate-300';
  };

  return (
    <div className="space-y-6">
      <section className="bg-white border border-slate-200 rounded-xl p-5">
        <h2 className="text-lg font-bold text-slate-900">Crop Diversification &amp; Concentration Analysis</h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Measure state-level dependency on dominant crops using the Herfindahl-Hirschman Index (HHI) and Shannon Diversity Index
        </p>
      </section>

      {/* Indicator Explanation + Top Diversified vs Concentrated Highlights */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-6 bg-emerald-50/60 border border-emerald-200 rounded-xl p-4 flex items-start gap-3 text-xs text-slate-700">
          <Info className="w-4 h-4 text-[#14532D] shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-semibold text-[#14532D]">How Diversification Indicators Work</p>
            <p className="leading-relaxed">
              <strong>Shannon Diversity Index (H&apos; = -Σ pᵢ ln pᵢ)</strong> increases as a state produces more crops with balanced shares.{' '}
              <strong>Herfindahl-Hirschman Index (HHI = Σ sᵢ² × 10,000)</strong> ranges up to 10,000: values above 2,500 indicate high concentration in one or two crops, while lower values reflect broader diversification.
            </p>
          </div>
        </div>

        <div className="lg:col-span-3 bg-[#0B3322] text-white rounded-xl p-4">
          <p className="text-xs text-emerald-200">Most Diversified State</p>
          <p className="text-lg font-bold mt-1">{mostDiversified?.state || 'N/A'}</p>
          <p className="text-xs text-emerald-100 mt-1 tabular-nums">
            Shannon H&apos;: {mostDiversified?.shannonIndex.toFixed(3)} · {mostDiversified?.significantCrops} major crops
          </p>
        </div>

        <div className="lg:col-span-3 bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Highest Crop Concentration</p>
          <p className="text-lg font-bold text-slate-900 mt-1">{mostConcentrated?.state || 'N/A'}</p>
          <p className="text-xs text-slate-600 mt-1 tabular-nums">
            HHI: {mostConcentrated?.hhi} · {mostConcentrated?.topCrop} ({mostConcentrated?.topCropSharePct}%)
          </p>
        </div>
      </section>

      {/* Diversity Bar Charts */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-5">
          <h3 className="text-base font-semibold text-slate-900">Shannon Crop Diversity Index by State</h3>
          <p className="text-xs text-slate-500 mt-0.5 mb-4">Higher score indicates balanced multi-crop production</p>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byShannon.slice(0, 12)} layout="vertical" margin={{ top: 4, right: 20, left: 24, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis type="category" dataKey="state" width={115} tick={{ fontSize: 11, fill: '#1E293B' }} />
                <Tooltip
                  formatter={(value: unknown) => [Number(value).toFixed(3), 'Shannon Index']}
                  contentStyle={{ borderRadius: '8px', borderColor: '#E2E8F0', fontSize: '12px' }}
                />
                <Bar dataKey="shannonIndex" fill="#15803D" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-5">
          <h3 className="text-base font-semibold text-slate-900">Crop Concentration Index (HHI) by State</h3>
          <p className="text-xs text-slate-500 mt-0.5 mb-4">Higher HHI reflects dependence on fewer dominant crops</p>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byHhiDesc.slice(0, 12)} layout="vertical" margin={{ top: 4, right: 20, left: 24, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                <XAxis type="number" domain={[0, 10000]} tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis type="category" dataKey="state" width={115} tick={{ fontSize: 11, fill: '#1E293B' }} />
                <Tooltip
                  formatter={(value: unknown) => [Number(value).toFixed(1), 'HHI (max 10,000)']}
                  contentStyle={{ borderRadius: '8px', borderColor: '#E2E8F0', fontSize: '12px' }}
                />
                <Bar dataKey="hhi" fill="#0B3322" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Crop Concentration Heatmap */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h3 className="text-base font-semibold text-slate-900">Crop Concentration Heatmap (% Share of State Output)</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Each cell shows the percentage share of a crop within the state&apos;s total agricultural output
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-2.5 px-4">State</th>
                {analytics.cropHeatmap.crops.map((c) => (
                  <th key={c} className="py-2.5 px-3 text-right whitespace-nowrap">
                    {c}
                  </th>
                ))}
                <th className="py-2.5 px-3 text-right">HHI</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {analytics.cropHeatmap.rows.map((row) => (
                <tr key={String(row.state)}>
                  <td className="py-2 px-4 font-semibold text-slate-900 whitespace-nowrap">{String(row.state)}</td>
                  {analytics.cropHeatmap.crops.map((c) => {
                    const pct = Number(row[c] ?? 0);
                    return (
                      <td key={c} className="p-1.5 text-right">
                        <div className={`px-2 py-1 rounded text-right font-mono tabular-nums ${getHeatColor(pct)}`}>
                          {pct > 0 ? `${pct.toFixed(1)}%` : '—'}
                        </div>
                      </td>
                    );
                  })}
                  <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-700 font-semibold">
                    {Number(row.hhi).toFixed(0)}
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
