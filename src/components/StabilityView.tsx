import React, { useState } from 'react';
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
} from 'recharts';
import { Info } from 'lucide-react';
import type { AnalyticsData } from '../types/analytics';
import { formatCompactNumber, formatExactNumber } from '../utils/formatters';

interface StabilityViewProps {
  analytics: AnalyticsData;
}

export const StabilityView: React.FC<StabilityViewProps> = ({ analytics }) => {
  const [entityMode, setEntityMode] = useState<'crops' | 'states'>('crops');
  const items = entityMode === 'crops' ? analytics.cropStability : analytics.stateStability;
  const [selectedName, setSelectedName] = useState<string>(items[0]?.name || '');

  const activeItem = items.find((i) => i.name === selectedName) || items[0];

  const badgeStyle = (cls: string) => {
    if (cls === 'Stable') return 'text-emerald-800 bg-emerald-50 border-emerald-200';
    if (cls === 'Moderately Variable') return 'text-amber-800 bg-amber-50 border-amber-200';
    if (cls === 'Highly Variable') return 'text-red-800 bg-red-50 border-red-200';
    return 'text-slate-700 bg-slate-100 border-slate-200';
  };

  return (
    <div className="space-y-6">
      <section className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Agricultural Risk &amp; Historical Stability Analysis</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Evaluate historical year-over-year variability using Standard Deviation and Coefficient of Variation (CV%)
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
          <button
            type="button"
            onClick={() => {
              setEntityMode('crops');
              setSelectedName(analytics.cropStability[0]?.name || '');
            }}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
              entityMode === 'crops' ? 'bg-white text-[#14532D] shadow-sm font-semibold' : 'text-slate-600'
            }`}
          >
            Crop Stability
          </button>
          <button
            type="button"
            onClick={() => {
              setEntityMode('states');
              setSelectedName(analytics.stateStability[0]?.name || '');
            }}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
              entityMode === 'states' ? 'bg-white text-[#14532D] shadow-sm font-semibold' : 'text-slate-600'
            }`}
          >
            State Stability
          </button>
        </div>
      </section>

      {/* Methodology & Disclaimer */}
      <section className="bg-emerald-50/60 border border-emerald-200 rounded-xl p-4 flex items-start gap-3 text-xs text-slate-700">
        <Info className="w-4 h-4 text-[#14532D] shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p className="font-semibold text-[#14532D]">Classification Method &amp; Scope Notice</p>
          <p className="leading-relaxed">
            Historical stability is measured from the sample Coefficient of Variation (CV = StdDev / Mean × 100):{' '}
            <strong>Stable</strong> (CV &lt; 15%), <strong>Moderately Variable</strong> (15% ≤ CV &lt; 30%), and{' '}
            <strong>Highly Variable</strong> (CV ≥ 30%). These statistics describe historical variance within the loaded dataset and do not predict future crop failure or natural disasters.
          </p>
        </div>
      </section>

      {/* Stability Overview Bar Chart + Selected Entity YoY Chart */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-5">
          <h3 className="text-base font-semibold text-slate-900">
            Coefficient of Variation (CV%) — {entityMode === 'crops' ? 'Crops' : 'States'}
          </h3>
          <p className="text-xs text-slate-500 mt-0.5 mb-4">Higher CV% indicates greater historical year-to-year fluctuation</p>
          <div className="h-[290px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={items.slice(0, 12)} layout="vertical" margin={{ top: 4, right: 20, left: 24, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                <XAxis type="number" tickFormatter={(v) => `${v}%`} tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis type="category" dataKey="name" width={115} tick={{ fontSize: 11, fill: '#1E293B' }} />
                <Tooltip
                  formatter={(value: unknown) => [`${Number(value).toFixed(2)}%`, 'Coefficient of Variation']}
                  contentStyle={{ borderRadius: '8px', borderColor: '#E2E8F0', fontSize: '12px' }}
                />
                <Bar dataKey="cvPercent" fill="#15803D" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Historical Trajectory — {activeItem?.name}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                CV: {activeItem?.cvPercent.toFixed(2)}% · Max consecutive declines: {activeItem?.maxConsecutiveDeclines}
              </p>
            </div>
            <select
              value={activeItem?.name || ''}
              onChange={(e) => setSelectedName(e.target.value)}
              className="px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-semibold text-[#14532D]"
            >
              {items.map((item) => (
                <option key={item.name} value={item.name}>
                  {item.name}
                </option>
              ))}
            </select>
          </div>

          <div className="h-[270px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={activeItem?.yearlySeries || []} margin={{ top: 8, right: 16, left: 0, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="year" tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis
                  tickFormatter={(v) => formatCompactNumber(Number(v))}
                  tick={{ fontSize: 11, fill: '#475569' }}
                  width={62}
                />
                <Tooltip
                  formatter={(value: unknown) => [`${formatExactNumber(Number(value))} Tonnes`, 'Annual Production']}
                  contentStyle={{ borderRadius: '8px', borderColor: '#E2E8F0', fontSize: '12px' }}
                />
                <Line
                  type="monotone"
                  dataKey="production"
                  stroke="#14532D"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: '#15803D' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Detailed Stability Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h3 className="text-base font-semibold text-slate-900">
            Historical Stability &amp; Volatility Matrix ({entityMode === 'crops' ? 'By Crop' : 'By State'})
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-2.5 px-4">Name</th>
                <th className="py-2.5 px-4 text-right">Years</th>
                <th className="py-2.5 px-4 text-right">Mean Production (T)</th>
                <th className="py-2.5 px-4 text-right">Std Dev (T)</th>
                <th className="py-2.5 px-4 text-right">CV %</th>
                <th className="py-2.5 px-4 text-right">Max Consec. Declines</th>
                <th className="py-2.5 px-4 text-right">Period Growth</th>
                <th className="py-2.5 px-4">Classification</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {items.map((item) => (
                <tr
                  key={item.name}
                  onClick={() => setSelectedName(item.name)}
                  className={`cursor-pointer ${
                    item.name === activeItem?.name ? 'bg-emerald-50/70' : 'hover:bg-slate-50'
                  }`}
                >
                  <td className="py-2.5 px-4 font-semibold text-slate-900">{item.name}</td>
                  <td className="py-2.5 px-4 text-right tabular-nums text-slate-600">{item.yearsObserved}</td>
                  <td className="py-2.5 px-4 text-right tabular-nums text-slate-700">
                    {formatExactNumber(item.meanProduction)}
                  </td>
                  <td className="py-2.5 px-4 text-right tabular-nums text-slate-600">
                    {formatExactNumber(item.stdDev)}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono font-semibold tabular-nums text-slate-900">
                    {item.cvPercent.toFixed(2)}%
                  </td>
                  <td className="py-2.5 px-4 text-right tabular-nums text-slate-600">
                    {item.maxConsecutiveDeclines}
                  </td>
                  <td
                    className={`py-2.5 px-4 text-right font-semibold tabular-nums ${
                      item.overallGrowthPct === null
                        ? 'text-slate-400'
                        : item.overallGrowthPct >= 0
                        ? 'text-emerald-700'
                        : 'text-red-600'
                    }`}
                  >
                    {item.overallGrowthPct === null
                      ? 'N/A'
                      : `${item.overallGrowthPct >= 0 ? '+' : ''}${item.overallGrowthPct.toFixed(2)}%`}
                  </td>
                  <td className="py-2.5 px-4">
                    <span className={`inline-block px-2 py-0.5 text-[11px] font-medium border rounded-md ${badgeStyle(item.classification)}`}>
                      {item.classification}
                    </span>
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
