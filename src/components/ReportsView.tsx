import React, { useState } from 'react';
import { Download, Printer } from 'lucide-react';
import type { AnalyticsData, ExecutionMode } from '../types/analytics';
import { downloadCsv, formatCompactNumber, formatExactNumber } from '../utils/formatters';

interface ReportsViewProps {
  analytics: AnalyticsData;
  isDemo: boolean;
  sourceName: string;
  mode: ExecutionMode;
}

type ReportType = 'national' | 'state' | 'crop' | 'seasonal' | 'stability' | 'diversification';

const REPORT_TYPES: { id: ReportType; label: string; title: string }[] = [
  { id: 'national', label: 'National Overview', title: 'National Crop Production Summary Report' },
  { id: 'state', label: 'State Performance', title: 'State Agricultural Performance & Index Report' },
  { id: 'crop', label: 'Crop Productivity', title: 'Crop Productivity & Growth Report' },
  { id: 'seasonal', label: 'Seasonal Production', title: 'Seasonal Agriculture Production Report' },
  { id: 'stability', label: 'Production Stability', title: 'Agricultural Risk & Production Stability Report' },
  { id: 'diversification', label: 'Diversification', title: 'Crop Diversification & Concentration (HHI) Report' },
];

export const ReportsView: React.FC<ReportsViewProps> = ({
  analytics,
  isDemo,
  sourceName,
  mode,
}) => {
  const [reportType, setReportType] = useState<ReportType>('national');
  const activeMeta = REPORT_TYPES.find((r) => r.id === reportType) || REPORT_TYPES[0];

  const handleExportCsv = () => {
    if (reportType === 'national') {
      downloadCsv(
        'national_crop_production_report.csv',
        ['Year', 'Active_States', 'Active_Crops', 'Total_Area_Ha', 'Total_Production_Tonnes', 'Avg_Yield_T_Per_Ha', 'YoY_Growth_Pct'],
        analytics.yearSummary.map((y) => [
          y.year,
          y.stateCount,
          y.cropCount,
          y.totalArea,
          y.totalProduction,
          y.avgYield,
          y.yoyGrowthPercent ?? '',
        ])
      );
    } else if (reportType === 'state') {
      downloadCsv(
        'state_agricultural_performance_report.csv',
        ['Rank', 'State', 'Districts', 'Area_Ha', 'Production_Tonnes', 'Avg_Yield', 'Period_Growth_Pct', 'Performance_Index'],
        analytics.stateSummary.map((s, idx) => [
          idx + 1,
          s.state,
          s.districtCount,
          s.totalArea,
          s.totalProduction,
          s.avgYield,
          s.productionGrowthPct ?? '',
          s.performanceIndex?.overall ?? '',
        ])
      );
    } else if (reportType === 'crop') {
      downloadCsv(
        'crop_productivity_report.csv',
        ['Rank', 'Crop', 'Producing_States', 'Area_Ha', 'Production_Tonnes', 'Avg_Yield', 'Share_Pct', 'Prod_Growth_Pct'],
        analytics.cropSummary.map((c, idx) => [
          idx + 1,
          c.crop,
          c.stateCount,
          c.totalArea,
          c.totalProduction,
          c.avgYield,
          c.sharePercent,
          c.productionGrowthPct ?? '',
        ])
      );
    } else if (reportType === 'seasonal') {
      downloadCsv(
        'seasonal_production_report.csv',
        ['Season', 'States', 'Crops', 'Area_Ha', 'Production_Tonnes', 'Avg_Yield', 'Share_Pct'],
        analytics.seasonalSummary.map((sn) => [
          sn.season,
          sn.stateCount,
          sn.cropCount,
          sn.totalArea,
          sn.totalProduction,
          sn.avgYield,
          sn.sharePercent,
        ])
      );
    } else if (reportType === 'stability') {
      downloadCsv(
        'production_stability_report.csv',
        ['Crop', 'Years_Observed', 'Mean_Production_T', 'Std_Dev_T', 'CV_Pct', 'Max_Consec_Declines', 'Classification'],
        analytics.cropStability.map((st) => [
          st.name,
          st.yearsObserved,
          st.meanProduction,
          st.stdDev,
          st.cvPercent,
          st.maxConsecutiveDeclines,
          st.classification,
        ])
      );
    } else {
      downloadCsv(
        'crop_diversification_report.csv',
        ['State', 'Distinct_Crops', 'Significant_Crops', 'Top_Crop', 'Top_Crop_Share_Pct', 'HHI', 'Shannon_Index'],
        analytics.stateSummary.map((s) => [
          s.state,
          s.cropCount,
          s.significantCrops,
          s.topCrop,
          s.topCropSharePct,
          s.hhi,
          s.shannonIndex,
        ])
      );
    }
  };

  return (
    <div className="space-y-6">
      <section className="no-print bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Agricultural Intelligence Reports &amp; Export</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Select from 6 standardized academic reports to preview, download CSV, or print
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-[#14532D] bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 rounded-lg cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#14532D] hover:bg-[#0B3322] rounded-lg cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Print Report
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {REPORT_TYPES.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setReportType(r.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                reportType === r.id
                  ? 'bg-[#14532D] text-white font-semibold'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </section>

      <article className="bg-white border border-slate-200 rounded-xl p-8 space-y-6">
        <header className="border-b border-slate-200 pb-5 flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-[#15803D]">
              AgriInsight India · B.Tech Big Data Analytics Project (Apache Pig &amp; Hive)
            </p>
            <h1 className="text-2xl font-bold text-slate-900 mt-1">{activeMeta.title}</h1>
            <p className="text-xs text-slate-500 mt-1.5">
              Source: {sourceName} ({isDemo ? 'DEMO DATA' : 'Uploaded Dataset'}) · Mode:{' '}
              {mode === 'demo' ? 'Python Simulation' : 'Hadoop Cluster'}
            </p>
          </div>
          <div className="text-right text-xs text-slate-500 tabular-nums">
            <p>Generated on {new Date().toLocaleDateString('en-IN', { dateStyle: 'medium' })}</p>
            <p className="mt-0.5">{analytics.kpis.recordCount} cleaned records analyzed</p>
          </div>
        </header>

        <section className="grid grid-cols-2 sm:grid-cols-4 gap-4 print-break-inside-avoid">
          <div className="border border-slate-200 rounded-lg p-3.5">
            <p className="text-xs text-slate-500">Total Production</p>
            <p className="text-lg font-bold text-slate-900 mt-0.5 tabular-nums">
              {formatCompactNumber(analytics.kpis.totalProduction)} T
            </p>
          </div>
          <div className="border border-slate-200 rounded-lg p-3.5">
            <p className="text-xs text-slate-500">Cultivated Area</p>
            <p className="text-lg font-bold text-slate-900 mt-0.5 tabular-nums">
              {formatCompactNumber(analytics.kpis.totalArea)} Ha
            </p>
          </div>
          <div className="border border-slate-200 rounded-lg p-3.5">
            <p className="text-xs text-slate-500">Top State / Crop</p>
            <p className="text-sm font-bold text-[#14532D] mt-1 truncate">
              {analytics.insights.highestProducingState} / {analytics.insights.mostProducedCrop}
            </p>
          </div>
          <div className="border border-slate-200 rounded-lg p-3.5">
            <p className="text-xs text-slate-500">Weighted Avg Yield</p>
            <p className="text-lg font-bold text-slate-900 mt-0.5 tabular-nums">
              {analytics.kpis.avgYield.toFixed(2)} T/Ha
            </p>
          </div>
        </section>

        <section className="overflow-x-auto">
          {reportType === 'national' && (
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-y border-slate-200 font-semibold text-slate-700">
                  <th className="py-2.5 px-3">Year</th>
                  <th className="py-2.5 px-3 text-right">States</th>
                  <th className="py-2.5 px-3 text-right">Crops</th>
                  <th className="py-2.5 px-3 text-right">Area (Ha)</th>
                  <th className="py-2.5 px-3 text-right">Production (T)</th>
                  <th className="py-2.5 px-3 text-right">Avg Yield</th>
                  <th className="py-2.5 px-3 text-right">YoY Growth</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {analytics.yearSummary.map((y) => (
                  <tr key={y.year}>
                    <td className="py-2 px-3 font-semibold tabular-nums">{y.year}</td>
                    <td className="py-2 px-3 text-right tabular-nums">{y.stateCount}</td>
                    <td className="py-2 px-3 text-right tabular-nums">{y.cropCount}</td>
                    <td className="py-2 px-3 text-right tabular-nums">{formatExactNumber(y.totalArea)}</td>
                    <td className="py-2 px-3 text-right font-semibold tabular-nums">{formatExactNumber(y.totalProduction)}</td>
                    <td className="py-2 px-3 text-right tabular-nums text-[#14532D]">{y.avgYield.toFixed(2)}</td>
                    <td className="py-2 px-3 text-right tabular-nums">
                      {y.yoyGrowthPercent === null ? 'Baseline' : `${y.yoyGrowthPercent >= 0 ? '+' : ''}${y.yoyGrowthPercent.toFixed(2)}%`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {reportType === 'state' && (
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-y border-slate-200 font-semibold text-slate-700">
                  <th className="py-2.5 px-3">Rank</th>
                  <th className="py-2.5 px-3">State</th>
                  <th className="py-2.5 px-3 text-right">Districts</th>
                  <th className="py-2.5 px-3 text-right">Area (Ha)</th>
                  <th className="py-2.5 px-3 text-right">Production (T)</th>
                  <th className="py-2.5 px-3 text-right">Yield (T/Ha)</th>
                  <th className="py-2.5 px-3 text-right">Perf. Index</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {analytics.stateSummary.map((s, idx) => (
                  <tr key={s.state}>
                    <td className="py-2 px-3 font-mono text-slate-500 tabular-nums">{idx + 1}</td>
                    <td className="py-2 px-3 font-medium text-slate-900">{s.state}</td>
                    <td className="py-2 px-3 text-right tabular-nums">{s.districtCount}</td>
                    <td className="py-2 px-3 text-right tabular-nums">{formatExactNumber(s.totalArea)}</td>
                    <td className="py-2 px-3 text-right font-semibold tabular-nums">{formatExactNumber(s.totalProduction)}</td>
                    <td className="py-2 px-3 text-right tabular-nums text-[#14532D]">{s.avgYield.toFixed(2)}</td>
                    <td className="py-2 px-3 text-right font-mono font-semibold tabular-nums">
                      {s.performanceIndex?.overall.toFixed(1) ?? '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {reportType === 'crop' && (
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-y border-slate-200 font-semibold text-slate-700">
                  <th className="py-2.5 px-3">Rank</th>
                  <th className="py-2.5 px-3">Crop</th>
                  <th className="py-2.5 px-3 text-right">States</th>
                  <th className="py-2.5 px-3 text-right">Area (Ha)</th>
                  <th className="py-2.5 px-3 text-right">Production (T)</th>
                  <th className="py-2.5 px-3 text-right">Yield</th>
                  <th className="py-2.5 px-3 text-right">Share %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {analytics.cropSummary.map((c, idx) => (
                  <tr key={c.crop}>
                    <td className="py-2 px-3 font-mono text-slate-500 tabular-nums">{idx + 1}</td>
                    <td className="py-2 px-3 font-medium text-slate-900">{c.crop}</td>
                    <td className="py-2 px-3 text-right tabular-nums">{c.stateCount}</td>
                    <td className="py-2 px-3 text-right tabular-nums">{formatExactNumber(c.totalArea)}</td>
                    <td className="py-2 px-3 text-right font-semibold tabular-nums">{formatExactNumber(c.totalProduction)}</td>
                    <td className="py-2 px-3 text-right tabular-nums text-[#14532D]">{c.avgYield.toFixed(2)}</td>
                    <td className="py-2 px-3 text-right tabular-nums">{c.sharePercent.toFixed(2)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {reportType === 'seasonal' && (
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-y border-slate-200 font-semibold text-slate-700">
                  <th className="py-2.5 px-3">Season</th>
                  <th className="py-2.5 px-3 text-right">States</th>
                  <th className="py-2.5 px-3 text-right">Crops</th>
                  <th className="py-2.5 px-3 text-right">Area (Ha)</th>
                  <th className="py-2.5 px-3 text-right">Production (T)</th>
                  <th className="py-2.5 px-3 text-right">Avg Yield</th>
                  <th className="py-2.5 px-3 text-right">Share %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {analytics.seasonalSummary.map((sn) => (
                  <tr key={sn.season}>
                    <td className="py-2 px-3 font-semibold text-slate-900">{sn.season}</td>
                    <td className="py-2 px-3 text-right tabular-nums">{sn.stateCount}</td>
                    <td className="py-2 px-3 text-right tabular-nums">{sn.cropCount}</td>
                    <td className="py-2 px-3 text-right tabular-nums">{formatExactNumber(sn.totalArea)}</td>
                    <td className="py-2 px-3 text-right font-semibold tabular-nums">{formatExactNumber(sn.totalProduction)}</td>
                    <td className="py-2 px-3 text-right tabular-nums text-[#14532D]">{sn.avgYield.toFixed(2)}</td>
                    <td className="py-2 px-3 text-right tabular-nums">{sn.sharePercent.toFixed(2)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {reportType === 'stability' && (
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-y border-slate-200 font-semibold text-slate-700">
                  <th className="py-2.5 px-3">Crop</th>
                  <th className="py-2.5 px-3 text-right">Years</th>
                  <th className="py-2.5 px-3 text-right">Mean (T)</th>
                  <th className="py-2.5 px-3 text-right">Std Dev (T)</th>
                  <th className="py-2.5 px-3 text-right">CV %</th>
                  <th className="py-2.5 px-3">Classification</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {analytics.cropStability.map((st) => (
                  <tr key={st.name}>
                    <td className="py-2 px-3 font-medium text-slate-900">{st.name}</td>
                    <td className="py-2 px-3 text-right tabular-nums">{st.yearsObserved}</td>
                    <td className="py-2 px-3 text-right tabular-nums">{formatExactNumber(st.meanProduction)}</td>
                    <td className="py-2 px-3 text-right tabular-nums">{formatExactNumber(st.stdDev)}</td>
                    <td className="py-2 px-3 text-right font-mono font-semibold tabular-nums">{st.cvPercent.toFixed(2)}%</td>
                    <td className="py-2 px-3 text-slate-700">{st.classification}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {reportType === 'diversification' && (
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-y border-slate-200 font-semibold text-slate-700">
                  <th className="py-2.5 px-3">State</th>
                  <th className="py-2.5 px-3 text-right">Crops</th>
                  <th className="py-2.5 px-3 text-right">Significant Crops (≥5%)</th>
                  <th className="py-2.5 px-3">Top Crop (Share %)</th>
                  <th className="py-2.5 px-3 text-right">HHI</th>
                  <th className="py-2.5 px-3 text-right">Shannon Index</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {analytics.stateSummary.map((s) => (
                  <tr key={s.state}>
                    <td className="py-2 px-3 font-medium text-slate-900">{s.state}</td>
                    <td className="py-2 px-3 text-right tabular-nums">{s.cropCount}</td>
                    <td className="py-2 px-3 text-right tabular-nums">{s.significantCrops}</td>
                    <td className="py-2 px-3 text-slate-700">{s.topCrop} ({s.topCropSharePct}%)</td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums">{s.hhi}</td>
                    <td className="py-2 px-3 text-right font-mono font-semibold tabular-nums text-[#14532D]">
                      {s.shannonIndex.toFixed(3)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        <footer className="border-t border-slate-200 pt-4 text-xs text-slate-500 flex flex-wrap justify-between gap-2">
          <span>AgriInsight India · Agricultural CSV → HDFS → Apache Pig → Apache Hive → Intelligence Dashboard</span>
          <span>Analytical academic report</span>
        </footer>
      </article>
    </div>
  );
};
