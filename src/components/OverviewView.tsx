import React, { useMemo } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  ScatterChart,
  Scatter,
  ZAxis,
} from 'recharts';
import { ArrowRight, Filter, RotateCcw, Sparkles } from 'lucide-react';
import type { AnalyticsData, ExecutionMode, NavPage } from '../types/analytics';
import { formatCompactNumber, formatExactNumber } from '../utils/formatters';

interface OverviewViewProps {
  analytics: AnalyticsData;
  isDemo: boolean;
  sourceName: string;
  enrichmentSourceName: string;
  mode: ExecutionMode;
  selectedYear: string;
  selectedSeason: string;
  selectedState: string;
  selectedCrop: string;
  onYearChange: (year: string) => void;
  onSeasonChange: (season: string) => void;
  onStateChange: (state: string) => void;
  onCropChange: (crop: string) => void;
  onResetFilters: () => void;
  onNavigate: (page: NavPage) => void;
}

const CHART_GREENS = [
  '#0B3322',
  '#14532D',
  '#15803D',
  '#16A34A',
  '#0D9488',
  '#65A30D',
  '#84CC16',
];

const PIPELINE_STAGES = [
  { step: '01', label: 'Agricultural CSV', detail: 'Raw State & District Data' },
  { step: '02', label: 'HDFS', detail: 'Distributed Block Storage' },
  { step: '03', label: 'Apache Pig', detail: 'Clean, Filter & Group ETL' },
  { step: '04', label: 'Processed Data', detail: 'Deduplicated Records' },
  { step: '05', label: 'Apache Hive', detail: 'HiveQL Analytical Tables' },
  { step: '06', label: 'Python API', detail: 'Statistical & Index Engine' },
  { step: '07', label: 'AgriInsight UI', detail: 'Maps, Charts & Reports' },
];

export const OverviewView: React.FC<OverviewViewProps> = ({
  analytics,
  isDemo,
  sourceName,
  enrichmentSourceName,
  mode,
  selectedYear,
  selectedSeason,
  selectedState,
  selectedCrop,
  onYearChange,
  onSeasonChange,
  onStateChange,
  onCropChange,
  onResetFilters,
  onNavigate,
}) => {
  const top10States = useMemo(() => analytics.stateSummary.slice(0, 10), [analytics.stateSummary]);

  const topCropsPie = useMemo(() => {
    const top6 = analytics.cropSummary.slice(0, 6);
    const others = analytics.cropSummary.slice(6);
    if (others.length === 0) return top6;
    const otherProd = others.reduce((acc, c) => acc + c.totalProduction, 0);
    const otherShare = others.reduce((acc, c) => acc + c.sharePercent, 0);
    return [
      ...top6,
      {
        crop: 'Others',
        stateCount: others.length,
        totalArea: others.reduce((acc, c) => acc + c.totalArea, 0),
        totalProduction: otherProd,
        avgYield: 0,
        sharePercent: Number(otherShare.toFixed(2)),
        records: others.reduce((acc, c) => acc + c.records, 0),
        productionGrowthPct: null,
        areaGrowthPct: null,
        yieldGrowthPct: null,
      },
    ];
  }, [analytics.cropSummary]);

  const scatterData = useMemo(
    () =>
      analytics.scatterPoints.map((pt) => ({
        area: pt.Area,
        production: pt.Production,
        yieldVal: pt.Yield,
        label: `${pt.Crop} · ${pt.District}, ${pt.State} (${pt.Crop_Year})`,
      })),
    [analytics.scatterPoints]
  );

  const hasActiveFilter =
    selectedYear !== 'All' ||
    selectedSeason !== 'All' ||
    selectedState !== 'All' ||
    selectedCrop !== 'All';

  return (
    <div className="space-y-6">
      {/* Academic Presentation Hero & Architecture Strip */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 p-6 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                <span className="font-semibold text-[#14532D]">
                  {isDemo ? 'DEMO DATA' : 'UPLOADED DATASET'}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono">{sourceName}</span>
                <span aria-hidden="true">·</span>
                <span>{mode === 'demo' ? 'Python Simulated Pig & Hive' : 'Hadoop Big Data Mode'}</span>
              </div>
              <h2 className="text-xl lg:text-2xl font-bold tracking-tight text-slate-900 max-w-2xl" style={{ textWrap: 'balance' }}>
                AgriInsight India – Smart Crop Production Analysis Using Apache Pig and Hive
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed max-w-2xl">
                Agricultural intelligence platform transforming Indian state and district crop records through HDFS storage, Apache Pig data cleansing, Apache HiveQL warehousing, and statistical yield, stability, and diversification analytics.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => onNavigate('bigdata')}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#14532D] hover:bg-[#0B3322] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Open Pig &amp; Hive Lab
              </button>
              <button
                type="button"
                onClick={() => onNavigate('map')}
                className="px-4 py-2 text-xs font-semibold text-[#14532D] bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Explore India Map
              </button>
              <button
                type="button"
                onClick={() => onNavigate('dataset')}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Upload Dataset
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 relative min-h-[190px] bg-[#0B3322]">
            <img
              src="/src/assets/images/agri_fields_banner_1796193961221.jpg"
              alt="Aerial view of Indian terraced rice and wheat agricultural fields"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover lg:absolute lg:inset-0"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0B3322]/90 via-[#0B3322]/35 to-transparent flex items-end p-5">
              <div className="text-white">
                <p className="text-xs font-medium text-emerald-200">National Agriculture Intelligence</p>
                <p className="text-sm font-semibold mt-0.5 tabular-nums">
                  {analytics.kpis.recordCount.toLocaleString('en-IN')} cleaned records · {analytics.kpis.stateCount} States · {analytics.kpis.cropCount} Crops
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Big Data Architecture Pipeline Strip */}
        <div className="border-t border-slate-200 bg-[#F8FAF9] px-6 py-3.5">
          <div className="flex flex-wrap items-center gap-2">
            {PIPELINE_STAGES.map((stage, idx) => (
              <React.Fragment key={stage.step}>
                <div className="bg-white border border-slate-200 rounded-lg px-3 py-1.5 min-w-[115px]">
                  <div className="text-[11px] font-mono text-[#15803D] font-semibold">
                    {stage.step}. {stage.label}
                  </div>
                  <div className="text-[11px] text-slate-500">{stage.detail}</div>
                </div>
                {idx < PIPELINE_STAGES.length - 1 && (
                  <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0 hidden sm:block" />
                )}
              </React.Fragment>
            ))}
          </div>
        </div>
      </section>

      {/* Global Dataset Filter Bar */}
      <section className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
          <Filter className="w-4 h-4 text-[#15803D]" />
          <span>Global Dataset Filters</span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-xs text-slate-600">
            <span>Year</span>
            <select
              value={selectedYear}
              onChange={(e) => onYearChange(e.target.value)}
              className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-800"
            >
              <option value="All">All Years</option>
              {analytics.filters.years.map((y) => (
                <option key={y} value={String(y)}>
                  {y}
                </option>
              ))}
            </select>
          </label>

          <label className="flex items-center gap-2 text-xs text-slate-600">
            <span>Season</span>
            <select
              value={selectedSeason}
              onChange={(e) => onSeasonChange(e.target.value)}
              className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-800"
            >
              <option value="All">All Seasons</option>
              {analytics.filters.seasons.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>

          <label className="flex items-center gap-2 text-xs text-slate-600">
            <span>State</span>
            <select
              value={selectedState}
              onChange={(e) => onStateChange(e.target.value)}
              className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-800"
            >
              <option value="All">All States</option>
              {analytics.filters.states.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </label>

          <label className="flex items-center gap-2 text-xs text-slate-600">
            <span>Crop</span>
            <select
              value={selectedCrop}
              onChange={(e) => onCropChange(e.target.value)}
              className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-800"
            >
              <option value="All">All Crops</option>
              {analytics.filters.crops.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>

          {hasActiveFilter && (
            <button
              type="button"
              onClick={onResetFilters}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
          )}
        </div>
      </section>

      {/* 8 KPI & Key Leader Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500">Total Crop Production</p>
          <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
            {formatCompactNumber(analytics.kpis.totalProduction)}
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            {formatExactNumber(analytics.kpis.totalProduction)} Tonnes
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500">Total Cultivated Area</p>
          <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
            {formatCompactNumber(analytics.kpis.totalArea)}
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            {formatExactNumber(analytics.kpis.totalArea)} Hectares
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500">Coverage (States / Districts / Crops)</p>
          <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
            {analytics.kpis.stateCount} / {analytics.kpis.districtCount} / {analytics.kpis.cropCount}
          </p>
          <p className="text-xs text-slate-500 mt-1">Active agricultural regions &amp; varieties</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500">Average Crop Yield</p>
          <p className="text-2xl font-bold text-[#14532D] mt-1 tabular-nums">
            {analytics.kpis.avgYield.toFixed(2)} T/Ha
          </p>
          <p className="text-xs text-slate-500 mt-1">Weighted Production / Area</p>
        </div>

        <div className="bg-[#0B3322] text-white rounded-xl p-4">
          <p className="text-xs text-emerald-200">Highest Producing State</p>
          <p className="text-lg font-bold mt-1 truncate">{analytics.insights.highestProducingState}</p>
          <p className="text-xs text-emerald-100 mt-1 tabular-nums">
            {formatCompactNumber(analytics.insights.highestProducingStateValue)} Tonnes
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Most Produced Crop</p>
          <p className="text-lg font-bold text-slate-900 mt-1 truncate">{analytics.insights.mostProducedCrop}</p>
          <p className="text-xs text-slate-600 mt-1 tabular-nums">
            {formatCompactNumber(analytics.insights.mostProducedCropValue)} Tonnes
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Highest Yielding Crop</p>
          <p className="text-lg font-bold text-slate-900 mt-1 truncate">{analytics.insights.highestYieldingCrop}</p>
          <p className="text-xs text-slate-600 mt-1 tabular-nums">
            {analytics.insights.highestYieldingCropValue.toFixed(2)} Tonnes / Ha
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Latest Production Year</p>
          <p className="text-lg font-bold text-slate-900 mt-1 tabular-nums">
            {analytics.insights.latestYear ?? 'N/A'}
          </p>
          <p className="text-xs text-slate-600 mt-1 tabular-nums">
            {analytics.filters.years.length} observed year(s)
          </p>
        </div>
      </section>

      {/* Primary Charts: State Production Ranking + Crop Share + Seasonal Distribution */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">State-Wise Production Ranking</h3>
              <p className="text-xs text-slate-500">Top 10 producing states (Tonnes)</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('states')}
              className="text-xs font-medium text-[#15803D] hover:text-[#14532D] cursor-pointer"
            >
              State Index
            </button>
          </div>
          <div className="h-[270px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={top10States} margin={{ top: 8, right: 8, left: 0, bottom: 32 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="state"
                  tick={{ fontSize: 10, fill: '#475569' }}
                  angle={-25}
                  textAnchor="end"
                  interval={0}
                  height={52}
                />
                <YAxis tickFormatter={(v) => formatCompactNumber(Number(v))} tick={{ fontSize: 11, fill: '#475569' }} width={56} />
                <Tooltip
                  formatter={(value: unknown) => [`${formatExactNumber(Number(value))} T`, 'Production']}
                  contentStyle={{ borderRadius: '8px', borderColor: '#E2E8F0', fontSize: '12px' }}
                />
                <Bar dataKey="totalProduction" fill="#15803D" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Crop Production Distribution</h3>
              <p className="text-xs text-slate-500">Share of aggregate output</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('crops')}
              className="text-xs font-medium text-[#15803D] hover:text-[#14532D] cursor-pointer"
            >
              Crop Detail
            </button>
          </div>
          <div className="h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={topCropsPie}
                  dataKey="totalProduction"
                  nameKey="crop"
                  cx="50%"
                  cy="50%"
                  innerRadius={48}
                  outerRadius={80}
                  paddingAngle={2}
                >
                  {topCropsPie.map((entry, idx) => (
                    <Cell key={entry.crop} fill={CHART_GREENS[idx % CHART_GREENS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value: unknown) => [`${formatCompactNumber(Number(value))} T`, 'Production']}
                  contentStyle={{ borderRadius: '8px', borderColor: '#E2E8F0', fontSize: '12px' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap gap-x-3 gap-y-1 mt-2">
            {topCropsPie.map((item, idx) => (
              <div key={item.crop} className="flex items-center gap-1.5 text-[11px] text-slate-700">
                <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: CHART_GREENS[idx % CHART_GREENS.length] }} />
                <span>{item.crop}</span>
                <span className="text-slate-400 tabular-nums">{item.sharePercent}%</span>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-3 bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Seasonal Output</h3>
              <p className="text-xs text-slate-500">Kharif, Rabi, Zaid &amp; Whole Year</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('seasonal')}
              className="text-xs font-medium text-[#15803D] hover:text-[#14532D] cursor-pointer"
            >
              Details
            </button>
          </div>
          <div className="h-[270px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.seasonalSummary} layout="vertical" margin={{ top: 8, right: 12, left: 10, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                <XAxis type="number" tickFormatter={(v) => formatCompactNumber(Number(v))} tick={{ fontSize: 10, fill: '#475569' }} />
                <YAxis type="category" dataKey="season" width={72} tick={{ fontSize: 11, fill: '#1E293B' }} />
                <Tooltip
                  formatter={(value: unknown) => [`${formatExactNumber(Number(value))} T`, 'Production']}
                  contentStyle={{ borderRadius: '8px', borderColor: '#E2E8F0', fontSize: '12px' }}
                />
                <Bar dataKey="totalProduction" fill="#0B3322" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Historical Trend & Area vs Production Scatter */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-slate-900">Historical Production Trend</h3>
          <p className="text-xs text-slate-500 mt-0.5 mb-3">Multi-year aggregate output across active filters</p>
          <div className="h-[250px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={analytics.yearSummary} margin={{ top: 8, right: 16, left: 0, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="year" tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis tickFormatter={(v) => formatCompactNumber(Number(v))} tick={{ fontSize: 11, fill: '#475569' }} width={58} />
                <Tooltip
                  formatter={(value: unknown) => [`${formatExactNumber(Number(value))} T`, 'Total Production']}
                  contentStyle={{ borderRadius: '8px', borderColor: '#E2E8F0', fontSize: '12px' }}
                />
                <Line type="monotone" dataKey="totalProduction" stroke="#14532D" strokeWidth={2.5} dot={{ r: 4, fill: '#15803D' }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-slate-900">Cultivated Area vs. Production</h3>
          <p className="text-xs text-slate-500 mt-0.5 mb-3">District-level scatter correlation (Hectares vs. Tonnes)</p>
          <div className="h-[250px]">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 8, right: 16, left: 0, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis
                  type="number"
                  dataKey="area"
                  tickFormatter={(v) => formatCompactNumber(Number(v))}
                  tick={{ fontSize: 11, fill: '#475569' }}
                />
                <YAxis
                  type="number"
                  dataKey="production"
                  tickFormatter={(v) => formatCompactNumber(Number(v))}
                  tick={{ fontSize: 11, fill: '#475569' }}
                  width={58}
                />
                <ZAxis type="number" dataKey="yieldVal" range={[40, 200]} />
                <Tooltip
                  cursor={{ strokeDasharray: '3 3' }}
                  content={({ active, payload }) => {
                    if (!active || !payload || !payload.length) return null;
                    const pt = payload[0].payload as {
                      label: string;
                      area: number;
                      production: number;
                      yieldVal: number;
                    };
                    return (
                      <div className="bg-white border border-slate-200 rounded-lg p-2.5 text-xs shadow-sm">
                        <p className="font-semibold text-slate-900">{pt.label}</p>
                        <p className="text-slate-600 mt-1 tabular-nums">Area: {formatExactNumber(pt.area)} Ha</p>
                        <p className="text-slate-600 tabular-nums">Production: {formatExactNumber(pt.production)} T</p>
                        <p className="text-[#14532D] font-medium tabular-nums">Yield: {pt.yieldVal.toFixed(2)} T/Ha</p>
                      </div>
                    );
                  }}
                />
                <Scatter data={scatterData} fill="#15803D" fillOpacity={0.72} />
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Automated Statistical Agricultural Insight Engine */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#15803D]" />
            <div>
              <h3 className="text-base font-semibold text-slate-900">Automated Statistical Agricultural Insights</h3>
              <p className="text-xs text-slate-500">Generated strictly from active filtered calculations with metric &amp; basis citations</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {analytics.insightFeed.map((item, i) => (
            <div key={i} className="border border-slate-200 bg-[#F8FAF9] rounded-lg p-4 space-y-2">
              <div className="flex items-center justify-between text-[11px] font-medium">
                <span className="text-[#14532D] font-semibold">{item.category}</span>
                <span className="text-slate-500 font-mono">{item.period}</span>
              </div>
              <p className="text-xs font-medium text-slate-900 leading-relaxed">{item.statement}</p>
              <div className="pt-2 border-t border-slate-200 text-[11px] space-y-0.5">
                <div className="font-semibold text-[#14532D] tabular-nums">Metric: {item.metric}</div>
                <div className="text-slate-500">Basis: {item.basis}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Optional Agricultural Context Enrichment Section */}
      {analytics.enrichmentJoined.length > 0 && (
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-slate-900">Agricultural Context Comparison (Enrichment Layer)</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Comparing state production &amp; yield alongside rainfall, irrigation coverage, soil type, and temperature ({enrichmentSourceName || 'DEMO ENRICHMENT DATA'}). Observational comparison only.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('dataset')}
              className="text-xs font-medium text-[#15803D] hover:text-[#14532D] cursor-pointer"
            >
              Manage Enrichment CSV
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-2.5 px-4">State</th>
                  <th className="py-2.5 px-4 text-right">Production (T)</th>
                  <th className="py-2.5 px-4 text-right">Avg Yield (T/Ha)</th>
                  <th className="py-2.5 px-4 text-right">Rainfall (mm)</th>
                  <th className="py-2.5 px-4 text-right">Irrigation (%)</th>
                  <th className="py-2.5 px-4">Dominant Soil</th>
                  <th className="py-2.5 px-4 text-right">Avg Temp (°C)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {analytics.enrichmentJoined.slice(0, 12).map((row) => (
                  <tr key={row.state} className="hover:bg-slate-50">
                    <td className="py-2.5 px-4 font-medium text-slate-900">{row.state}</td>
                    <td className="py-2.5 px-4 text-right font-semibold tabular-nums text-slate-900">
                      {formatCompactNumber(row.totalProduction)}
                    </td>
                    <td className="py-2.5 px-4 text-right tabular-nums text-[#14532D] font-medium">
                      {row.avgYield.toFixed(2)}
                    </td>
                    <td className="py-2.5 px-4 text-right tabular-nums text-slate-600">
                      {row.rainfallMm !== null ? formatExactNumber(row.rainfallMm) : '—'}
                    </td>
                    <td className="py-2.5 px-4 text-right tabular-nums text-slate-600">
                      {row.irrigationPct !== null ? `${row.irrigationPct.toFixed(1)}%` : '—'}
                    </td>
                    <td className="py-2.5 px-4 text-slate-600">{row.soilType || '—'}</td>
                    <td className="py-2.5 px-4 text-right tabular-nums text-slate-600">
                      {row.avgTempC !== null ? `${row.avgTempC.toFixed(1)}°C` : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
};
