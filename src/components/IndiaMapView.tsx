import React, { useMemo, useState } from 'react';
import { MapPin } from 'lucide-react';
import { INDIA_STATES_GEO, coordsToSvgPath, getCentroid } from '../data/indiaStatesGeo';
import type { AnalyticsData } from '../types/analytics';
import { formatCompactNumber, formatExactNumber } from '../utils/formatters';

interface IndiaMapViewProps {
  analytics: AnalyticsData;
}

export const IndiaMapView: React.FC<IndiaMapViewProps> = ({ analytics }) => {
  const [selectedCrop, setSelectedCrop] = useState<string>('All');
  const [selectedYear, setSelectedYear] = useState<string>('All');
  const [activeStateName, setActiveStateName] = useState<string>(
    analytics.stateSummary[0]?.state || 'Uttar Pradesh'
  );
  const [hoveredState, setHoveredState] = useState<string | null>(null);

  const stateMetricsMap = useMemo(() => {
    const map = new Map<
      string,
      {
        state: string;
        production: number;
        area: number;
        yieldVal: number;
        districts: Set<string>;
        crops: Map<string, number>;
      }
    >();

    for (const r of analytics.records) {
      if (selectedCrop !== 'All' && r.Crop !== selectedCrop) continue;
      if (selectedYear !== 'All' && r.Crop_Year !== Number(selectedYear)) continue;

      const key = r.State.toLowerCase();
      const entry = map.get(key) || {
        state: r.State,
        production: 0,
        area: 0,
        yieldVal: 0,
        districts: new Set<string>(),
        crops: new Map<string, number>(),
      };
      entry.production += r.Production;
      entry.area += r.Area;
      entry.districts.add(r.District);
      entry.crops.set(r.Crop, (entry.crops.get(r.Crop) || 0) + r.Production);
      map.set(key, entry);
    }

    for (const entry of map.values()) {
      entry.yieldVal = entry.area > 0 ? Number((entry.production / entry.area).toFixed(2)) : 0;
    }
    return map;
  }, [analytics.records, selectedCrop, selectedYear]);

  const rankedStates = useMemo(
    () => Array.from(stateMetricsMap.values()).sort((a, b) => b.production - a.production),
    [stateMetricsMap]
  );

  const maxProd = useMemo(() => {
    let m = 0;
    for (const v of stateMetricsMap.values()) {
      if (v.production > m) m = v.production;
    }
    return m;
  }, [stateMetricsMap]);

  const getFillColor = (stateName: string, isSelected: boolean): string => {
    const entry = stateMetricsMap.get(stateName.toLowerCase());
    if (!entry || maxProd <= 0) {
      return isSelected ? '#94A3B8' : '#E2E8F0';
    }
    const ratio = entry.production / maxProd;
    if (ratio >= 0.65) return '#0B3322';
    if (ratio >= 0.35) return '#14532D';
    if (ratio >= 0.15) return '#16A34A';
    if (ratio >= 0.05) return '#4ADE80';
    return '#BBF7D0';
  };

  const activeMetric = stateMetricsMap.get(activeStateName.toLowerCase());
  const activeRank = rankedStates.findIndex((s) => s.state.toLowerCase() === activeStateName.toLowerCase()) + 1;
  const activeTopCrops = activeMetric
    ? Array.from(activeMetric.crops.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
    : [];

  return (
    <div className="space-y-6">
      {/* Header & Map Filters */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">India Agriculture Geographic Intelligence Map</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Click any Indian state polygon to inspect crop production intensity, cultivated area, and regional ranking
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
            <span>Crop</span>
            <select
              value={selectedCrop}
              onChange={(e) => setSelectedCrop(e.target.value)}
              className="px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-semibold text-[#14532D]"
            >
              <option value="All">All Crops</option>
              {analytics.filters.crops.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>

          <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
            <span>Year</span>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              className="px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-semibold text-[#14532D]"
            >
              <option value="All">All Years</option>
              {analytics.filters.years.map((y) => (
                <option key={y} value={String(y)}>
                  {y}
                </option>
              ))}
            </select>
          </label>
        </div>
      </section>

      {/* Map Canvas + State Detail Panel */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between gap-4 mb-3">
            <h3 className="text-sm font-semibold text-slate-900">
              State Production Choropleth ({selectedCrop} · {selectedYear === 'All' ? 'All Years' : selectedYear})
            </h3>
            {hoveredState && (
              <span className="text-xs font-medium text-[#14532D] tabular-nums">
                {hoveredState}:{' '}
                {stateMetricsMap.get(hoveredState.toLowerCase())
                  ? `${formatCompactNumber(stateMetricsMap.get(hoveredState.toLowerCase())!.production)} T`
                  : 'No records in filter'}
              </span>
            )}
          </div>

          <div className="bg-[#F6F8F7] border border-slate-200 rounded-lg p-3 flex justify-center">
            <svg
              viewBox="0 0 540 580"
              className="w-full max-w-[500px] h-auto select-none"
              role="img"
              aria-label="Interactive Choropleth Map of Indian States"
            >
              {INDIA_STATES_GEO.map((feat) => {
                const pathD = coordsToSvgPath(feat.coords);
                const [cx, cy] = getCentroid(feat.coords);
                const isSelected = feat.name.toLowerCase() === activeStateName.toLowerCase();
                const hasData = stateMetricsMap.has(feat.name.toLowerCase());
                const fill = getFillColor(feat.name, isSelected);
                const ratio = hasData && maxProd > 0 ? stateMetricsMap.get(feat.name.toLowerCase())!.production / maxProd : 0;

                return (
                  <g
                    key={feat.id}
                    onClick={() => setActiveStateName(feat.name)}
                    onMouseEnter={() => setHoveredState(feat.name)}
                    onMouseLeave={() => setHoveredState(null)}
                    className="cursor-pointer transition-opacity"
                  >
                    <path
                      d={pathD}
                      fill={fill}
                      stroke={isSelected ? '#F59E0B' : '#FFFFFF'}
                      strokeWidth={isSelected ? 2.4 : 1.1}
                    />
                    <text
                      x={cx}
                      y={cy}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize="9"
                      fontWeight={isSelected ? '700' : '600'}
                      fill={ratio >= 0.35 ? '#FFFFFF' : '#0F172A'}
                      pointerEvents="none"
                    >
                      {feat.code}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Intensity Scale Legend */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
            <span>Production Intensity Scale:</span>
            <div className="flex flex-wrap items-center gap-3">
              {[
                { color: '#E2E8F0', label: 'No Data' },
                { color: '#BBF7D0', label: 'Low' },
                { color: '#4ADE80', label: 'Moderate' },
                { color: '#16A34A', label: 'High' },
                { color: '#14532D', label: 'Very High' },
                { color: '#0B3322', label: 'Peak' },
              ].map((item) => (
                <div key={item.label} className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-sm border border-slate-300" style={{ backgroundColor: item.color }} />
                  <span>{item.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Selected State Details + Geographic Ranking */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center text-[#14532D]">
                  <MapPin className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">{activeStateName}</h3>
                  <p className="text-xs text-slate-500">
                    {activeRank > 0 ? `Rank #${activeRank} for ${selectedCrop}` : 'No records in active filter'}
                  </p>
                </div>
              </div>
            </div>

            {activeMetric ? (
              <>
                <div className="grid grid-cols-3 gap-3 pt-1">
                  <div className="bg-[#F8FAF9] border border-slate-200 rounded-lg p-3">
                    <p className="text-[11px] text-slate-500">Production</p>
                    <p className="text-sm font-bold text-slate-900 mt-0.5 tabular-nums">
                      {formatCompactNumber(activeMetric.production)} T
                    </p>
                  </div>
                  <div className="bg-[#F8FAF9] border border-slate-200 rounded-lg p-3">
                    <p className="text-[11px] text-slate-500">Area</p>
                    <p className="text-sm font-bold text-slate-900 mt-0.5 tabular-nums">
                      {formatCompactNumber(activeMetric.area)} Ha
                    </p>
                  </div>
                  <div className="bg-[#F8FAF9] border border-slate-200 rounded-lg p-3">
                    <p className="text-[11px] text-slate-500">Avg Yield</p>
                    <p className="text-sm font-bold text-[#14532D] mt-0.5 tabular-nums">
                      {activeMetric.yieldVal.toFixed(2)} T/Ha
                    </p>
                  </div>
                </div>

                <div>
                  <p className="text-xs font-semibold text-slate-700 mb-2">
                    Top Crops in {activeStateName} ({activeMetric.districts.size} district(s))
                  </p>
                  <div className="space-y-2">
                    {activeTopCrops.map(([cropName, prod]) => {
                      const pct = activeMetric.production > 0 ? (prod / activeMetric.production) * 100 : 0;
                      return (
                        <div key={cropName} className="space-y-1 text-xs">
                          <div className="flex justify-between">
                            <span className="font-medium text-slate-800">{cropName}</span>
                            <span className="text-slate-600 tabular-nums">
                              {formatExactNumber(prod)} T ({pct.toFixed(1)}%)
                            </span>
                          </div>
                          <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                            <div className="h-full bg-[#15803D]" style={{ width: `${Math.min(100, pct)}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </>
            ) : (
              <p className="text-xs text-slate-500 py-4">
                No production records exist for {activeStateName} under the selected Crop/Year filter. Click another highlighted state on the map.
              </p>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200">
              <h3 className="text-sm font-semibold text-slate-900">State Production Ranking ({selectedCrop})</h3>
            </div>
            <div className="overflow-y-auto max-h-[280px]">
              <table className="w-full text-left border-collapse">
                <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                  <tr>
                    <th className="py-2 px-3">#</th>
                    <th className="py-2 px-3">State</th>
                    <th className="py-2 px-3 text-right">Production (T)</th>
                    <th className="py-2 px-3 text-right">Yield</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {rankedStates.map((st, idx) => (
                    <tr
                      key={st.state}
                      onClick={() => setActiveStateName(st.state)}
                      className={`cursor-pointer ${
                        st.state.toLowerCase() === activeStateName.toLowerCase()
                          ? 'bg-emerald-50 font-semibold'
                          : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="py-2 px-3 font-mono text-slate-500 tabular-nums">{idx + 1}</td>
                      <td className="py-2 px-3 text-slate-900">{st.state}</td>
                      <td className="py-2 px-3 text-right tabular-nums text-slate-900">
                        {formatCompactNumber(st.production)}
                      </td>
                      <td className="py-2 px-3 text-right tabular-nums text-[#14532D]">{st.yieldVal.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
