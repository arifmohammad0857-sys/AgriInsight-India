import React, { useEffect, useState } from 'react';
import { AlertCircle, Check, Clock, Copy, Database, Download, Play, Table2, Terminal } from 'lucide-react';
import type {
  BigDataConfig,
  BigDataScripts,
  ExecutionMode,
  HiveQueryResponse,
  PigRunResponse,
} from '../types/analytics';
import { downloadCsv, formatExactNumber } from '../utils/formatters';

interface BigDataLabViewProps {
  activeCsv: string;
  columnMapping?: Record<string, string>;
  mode: ExecutionMode;
  bigDataConfig: BigDataConfig;
  scripts: BigDataScripts | null;
}

const HIVE_PRESET_QUERIES = [
  {
    id: 'top_states',
    label: '1. Top 10 Producing States',
    sql: `USE agri_analytics;
SELECT
    state AS State,
    ROUND(SUM(production), 2) AS Total_Production_Tonnes,
    ROUND(SUM(area), 2) AS Total_Area_Ha,
    ROUND(SUM(production) / NULLIF(SUM(area), 0), 2) AS Avg_Yield
FROM crop_production
GROUP BY state
ORDER BY Total_Production_Tonnes DESC
LIMIT 10;`,
  },
  {
    id: 'crop_analysis',
    label: '2. Crop-Wise Production',
    sql: `USE agri_analytics;
SELECT
    crop AS Crop,
    COUNT(DISTINCT state) AS States_Count,
    ROUND(SUM(area), 2) AS Total_Area_Ha,
    ROUND(SUM(production), 2) AS Total_Production_Tonnes,
    ROUND(AVG(yield), 2) AS Avg_Yield_T_Per_Ha
FROM crop_production
GROUP BY crop
ORDER BY Total_Production_Tonnes DESC;`,
  },
  {
    id: 'state_yield',
    label: '3. State-Wise Yield',
    sql: `USE agri_analytics;
SELECT
    state AS State,
    COUNT(DISTINCT district) AS Districts,
    COUNT(DISTINCT crop) AS Crops,
    ROUND(SUM(area), 2) AS Total_Area_Ha,
    ROUND(SUM(production), 2) AS Total_Production_Tonnes,
    ROUND(SUM(production) / NULLIF(SUM(area), 0), 2) AS Weighted_Yield
FROM crop_production
GROUP BY state
ORDER BY Weighted_Yield DESC;`,
  },
  {
    id: 'yearly_growth',
    label: '4. Year-Wise Growth',
    sql: `USE agri_analytics;
WITH yearly AS (
    SELECT
        crop_year AS Year,
        ROUND(SUM(area), 2) AS Total_Area_Ha,
        ROUND(SUM(production), 2) AS Total_Production_Tonnes
    FROM crop_production
    GROUP BY crop_year
)
SELECT
    Year,
    Total_Area_Ha,
    Total_Production_Tonnes,
    ROUND((Total_Production_Tonnes - LAG(Total_Production_Tonnes) OVER (ORDER BY Year))
        / NULLIF(LAG(Total_Production_Tonnes) OVER (ORDER BY Year), 0) * 100.0, 2) AS YoY_Growth_Pct
FROM yearly
ORDER BY Year ASC;`,
  },
  {
    id: 'seasonal',
    label: '5. Seasonal Comparisons',
    sql: `USE agri_analytics;
SELECT
    season AS Season,
    COUNT(DISTINCT state) AS Active_States,
    COUNT(DISTINCT crop) AS Active_Crops,
    ROUND(SUM(area), 2) AS Total_Area_Ha,
    ROUND(SUM(production), 2) AS Total_Production_Tonnes,
    ROUND(SUM(production) / NULLIF(SUM(area), 0), 2) AS Weighted_Yield
FROM crop_production
GROUP BY season
ORDER BY Total_Production_Tonnes DESC;`,
  },
  {
    id: 'district_rankings',
    label: '6. District-Wise Rankings',
    sql: `USE agri_analytics;
SELECT
    state AS State,
    district AS District,
    COUNT(DISTINCT crop) AS Crops_Cultivated,
    ROUND(SUM(area), 2) AS Total_Area_Ha,
    ROUND(SUM(production), 2) AS Total_Production_Tonnes,
    ROUND(SUM(production) / NULLIF(SUM(area), 0), 2) AS Avg_Yield
FROM crop_production
GROUP BY state, district
ORDER BY Total_Production_Tonnes DESC
LIMIT 15;`,
  },
  {
    id: 'diversification',
    label: '7. Crop Concentration (HHI)',
    sql: `USE agri_analytics;
WITH state_crop AS (
    SELECT state, crop, SUM(production) AS crop_prod FROM crop_production GROUP BY state, crop
),
state_total AS (
    SELECT state, SUM(crop_prod) AS total_prod, COUNT(DISTINCT crop) AS crop_count FROM state_crop GROUP BY state
),
shares AS (
    SELECT sc.state, sc.crop_prod / NULLIF(st.total_prod, 0) AS share, st.crop_count
    FROM state_crop sc JOIN state_total st ON sc.state = st.state
)
SELECT
    state AS State,
    MAX(crop_count) AS Distinct_Crops,
    ROUND(SUM(share * share) * 10000, 1) AS HHI_Index_10000,
    ROUND(-SUM(CASE WHEN share > 0 THEN share * LN(share) ELSE 0 END), 3) AS Shannon_Index
FROM shares
GROUP BY state
ORDER BY Shannon_Index DESC;`,
  },
  {
    id: 'stability',
    label: '8. Production Stability',
    sql: `USE agri_analytics;
WITH annual_crop AS (
    SELECT crop, crop_year, SUM(production) AS annual_prod FROM crop_production GROUP BY crop, crop_year
)
SELECT
    crop AS Crop,
    COUNT(crop_year) AS Years_Observed,
    ROUND(AVG(annual_prod), 2) AS Mean_Annual_Prod,
    ROUND(MIN(annual_prod), 2) AS Min_Annual_Prod,
    ROUND(MAX(annual_prod), 2) AS Max_Annual_Prod
FROM annual_crop
GROUP BY crop
ORDER BY Mean_Annual_Prod DESC;`,
  },
];

const HIVE_SCHEMA = [
  { col: 'state', type: 'STRING', desc: 'Indian state name' },
  { col: 'district', type: 'STRING', desc: 'Agricultural district' },
  { col: 'crop_year', type: 'INT', desc: 'Harvest year' },
  { col: 'season', type: 'STRING', desc: 'Kharif / Rabi / Zaid / Whole Year' },
  { col: 'crop', type: 'STRING', desc: 'Crop name' },
  { col: 'area', type: 'DOUBLE', desc: 'Cultivated area (Hectares)' },
  { col: 'production', type: 'DOUBLE', desc: 'Production output (Tonnes)' },
  { col: 'yield', type: 'DOUBLE', desc: 'Yield (Tonnes/Hectare)' },
];

interface QueryHistoryEntry {
  timestamp: string;
  querySnippet: string;
  fullQuery: string;
  rowCount: number;
  executionTimeMs: number;
  status: 'Success' | 'Error';
}

export const BigDataLabView: React.FC<BigDataLabViewProps> = ({
  activeCsv,
  columnMapping,
  mode,
  bigDataConfig,
  scripts,
}) => {
  const [activeTab, setActiveTab] = useState<'pig' | 'hive' | 'cli'>('pig');

  // Pig State
  const [pigLoading, setPigLoading] = useState(false);
  const [pigResult, setPigResult] = useState<PigRunResponse | null>(null);
  const [pigError, setPigError] = useState<string | null>(null);
  const [selectedPigScript, setSelectedPigScript] = useState('clean_data.pig');
  const [pigPreviewTab, setPigPreviewTab] = useState<'state' | 'crop' | 'seasonal' | 'cleaned'>('state');

  // Hive State
  const [hiveQuery, setHiveQuery] = useState(HIVE_PRESET_QUERIES[0].sql);
  const [hiveLoading, setHiveLoading] = useState(false);
  const [hiveResult, setHiveResult] = useState<HiveQueryResponse | null>(null);
  const [selectedHql, setSelectedHql] = useState('create_tables.hql');
  const [queryHistory, setQueryHistory] = useState<QueryHistoryEntry[]>([]);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const runPigPipeline = async () => {
    setPigLoading(true);
    setPigError(null);
    try {
      const resp = await fetch('/api/pig/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          csv: activeCsv,
          columnMapping,
          mode,
          webHdfsUrl: bigDataConfig.webHdfsUrl,
          hdfsPath: bigDataConfig.hdfsInputPath,
        }),
      });
      const data = (await resp.json()) as PigRunResponse;
      if (!resp.ok || !data.valid) {
        setPigError(data.error || 'Apache Pig execution failed.');
        setPigResult(null);
      } else {
        setPigResult(data);
      }
    } catch (e) {
      setPigError((e as Error).message);
    } finally {
      setPigLoading(false);
    }
  };

  const executeHiveQuery = async (sql = hiveQuery) => {
    setHiveLoading(true);
    try {
      const resp = await fetch('/api/hive/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          csv: activeCsv,
          columnMapping,
          query: sql,
          mode,
          hiveEndpoint: bigDataConfig.hiveEndpoint,
        }),
      });
      const data = (await resp.json()) as HiveQueryResponse;
      setHiveResult(data);
      setQueryHistory((prev) => [
        {
          timestamp: new Date().toLocaleTimeString('en-IN'),
          querySnippet: sql.replace(/\s+/g, ' ').slice(0, 72) + (sql.length > 72 ? '...' : ''),
          fullQuery: sql,
          rowCount: data.rowCount ?? 0,
          executionTimeMs: data.executionTimeMs ?? 0,
          status: data.success ? 'Success' : 'Error',
        },
        ...prev.slice(0, 9),
      ]);
    } catch (e) {
      setHiveResult({ success: false, error: (e as Error).message });
    } finally {
      setHiveLoading(false);
    }
  };

  useEffect(() => {
    if (mode === 'demo') {
      runPigPipeline();
      executeHiveQuery(hiveQuery);
    } else {
      setPigResult(null);
      setPigError(null);
      setHiveResult(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeCsv, mode]);

  const pigScripts = scripts?.pig || [];
  const activePigObj = pigScripts.find((s) => s.name === selectedPigScript) || pigScripts[0];
  const hqlScripts = scripts?.hive || [];
  const activeHqlObj = hqlScripts.find((s) => s.name === selectedHql) || hqlScripts[0];
  const cliScript = scripts?.commands?.[0];

  const copyText = async (key: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1600);
  };

  const exportPigOutput = () => {
    if (!pigResult?.outputs) return;
    if (pigPreviewTab === 'state') {
      downloadCsv(
        'pig_state_summary.csv',
        ['State', 'Districts', 'Crops', 'Total_Area_Ha', 'Total_Production_Tonnes', 'Avg_Yield'],
        pigResult.outputs.stateSummary.map((s) => [s.state, s.districtCount, s.cropCount, s.totalArea, s.totalProduction, s.avgYield])
      );
    } else if (pigPreviewTab === 'crop') {
      downloadCsv(
        'pig_crop_summary.csv',
        ['Crop', 'Producing_States', 'Total_Area_Ha', 'Total_Production_Tonnes', 'Avg_Yield'],
        pigResult.outputs.cropSummary.map((c) => [c.crop, c.stateCount, c.totalArea, c.totalProduction, c.avgYield])
      );
    } else if (pigPreviewTab === 'seasonal') {
      downloadCsv(
        'pig_seasonal_summary.csv',
        ['Season', 'States', 'Crops', 'Total_Area_Ha', 'Total_Production_Tonnes', 'Avg_Yield'],
        pigResult.outputs.seasonalSummary.map((sn) => [sn.season, sn.stateCount, sn.cropCount, sn.totalArea, sn.totalProduction, sn.avgYield])
      );
    } else {
      downloadCsv(
        'pig_cleaned_crops.csv',
        ['State', 'District', 'Crop_Year', 'Season', 'Crop', 'Area', 'Production', 'Yield'],
        pigResult.outputs.cleanedPreview.map((r) => [r.State, r.District, r.Crop_Year, r.Season, r.Crop, r.Area, r.Production, r.Yield])
      );
    }
  };

  return (
    <div className="space-y-6">
      {/* Lab Header & Tab Switcher */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Apache Pig &amp; Apache Hive Big Data Lab</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {mode === 'demo'
              ? 'Demo Mode: Python engine simulates Pig Latin ETL & SQLite executes HiveQL queries. Clearly distinct from real cluster execution.'
              : 'Big Data Mode: Submits real HDFS, Pig MapReduce, and HiveServer2 jobs to your configured Hadoop cluster.'}
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
          <button
            type="button"
            onClick={() => setActiveTab('pig')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
              activeTab === 'pig' ? 'bg-white text-[#14532D] shadow-sm font-semibold' : 'text-slate-600'
            }`}
          >
            <Terminal className="w-3.5 h-3.5" />
            Apache Pig ETL
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('hive')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
              activeTab === 'hive' ? 'bg-white text-[#14532D] shadow-sm font-semibold' : 'text-slate-600'
            }`}
          >
            <Database className="w-3.5 h-3.5" />
            Apache HiveQL
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('cli')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
              activeTab === 'cli' ? 'bg-white text-[#14532D] shadow-sm font-semibold' : 'text-slate-600'
            }`}
          >
            HDFS &amp; Hadoop CLI
          </button>
        </div>
      </section>

      {/* TAB 1: APACHE PIG ETL */}
      {activeTab === 'pig' && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="text-xs text-slate-600">
              <span className="font-semibold text-slate-900">7 Pig Latin Scripts:</span> load, clean, state, crop, seasonal, stability &amp; diversification
            </div>
            <button
              type="button"
              onClick={runPigPipeline}
              disabled={pigLoading}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#14532D] hover:bg-[#0B3322] disabled:opacity-60 rounded-lg cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              {pigLoading ? 'Running Pig Pipeline...' : mode === 'demo' ? 'Run Pig Simulation' : 'Execute on Hadoop Pig'}
            </button>
          </div>

          {pigError && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-start gap-3 text-xs text-red-800">
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Apache Pig Execution Error</p>
                <p className="mt-0.5">{pigError}</p>
              </div>
            </div>
          )}

          {pigResult?.metrics && pigResult.steps && (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <p className="text-xs text-slate-500">Raw Loaded</p>
                  <p className="text-xl font-bold text-slate-900 mt-1 tabular-nums">{pigResult.metrics.rawRowCount}</p>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <p className="text-xs text-slate-500">Invalid Filtered</p>
                  <p className="text-xl font-bold text-amber-700 mt-1 tabular-nums">{pigResult.metrics.invalidRowCount}</p>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <p className="text-xs text-slate-500">Duplicates Removed</p>
                  <p className="text-xl font-bold text-amber-700 mt-1 tabular-nums">{pigResult.metrics.duplicateCount}</p>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <p className="text-xs text-slate-500">Yield Computed</p>
                  <p className="text-xl font-bold text-slate-900 mt-1 tabular-nums">{pigResult.metrics.yieldComputedCount}</p>
                </div>
                <div className="bg-[#0B3322] text-white rounded-xl p-4">
                  <p className="text-xs text-emerald-200">Cleaned Output</p>
                  <p className="text-xl font-bold mt-1 tabular-nums">{pigResult.metrics.cleanedRowCount}</p>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-900">{pigResult.engine}</span>
                  <span className="font-mono text-[#14532D]">{pigResult.executionTimeMs} ms</span>
                </div>
                <div className="divide-y divide-slate-100">
                  {pigResult.steps.map((step, i) => (
                    <div key={step.id} className="px-5 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                      <div>
                        <span className="font-mono font-semibold text-[#15803D]">0{i + 1}. {step.script}</span>
                        <p className="font-medium text-slate-900 mt-0.5">{step.operation}</p>
                        <p className="text-slate-500">{step.details}</p>
                      </div>
                      <div className="font-mono tabular-nums text-slate-700">
                        In: {step.inputRows} → <span className="font-semibold text-[#14532D]">Out: {step.outputRows}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
              <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-900">Pig Latin Script Viewer</h3>
                <button
                  type="button"
                  onClick={() => activePigObj && copyText('pig', activePigObj.content)}
                  className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium bg-slate-100 hover:bg-slate-200 rounded-md cursor-pointer"
                >
                  {copiedKey === 'pig' ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedKey === 'pig' ? 'Copied' : 'Copy'}
                </button>
              </div>
              <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap gap-1.5">
                {pigScripts.map((s) => (
                  <button
                    key={s.name}
                    type="button"
                    onClick={() => setSelectedPigScript(s.name)}
                    className={`px-2 py-1 text-[11px] font-mono rounded cursor-pointer ${
                      activePigObj?.name === s.name ? 'bg-[#14532D] text-white' : 'bg-white border border-slate-200 text-slate-700'
                    }`}
                  >
                    {s.name}
                  </button>
                ))}
              </div>
              <pre className="p-4 bg-[#0B2519] text-emerald-100 text-xs font-mono overflow-x-auto leading-relaxed flex-1 min-h-[340px]">
                <code>{activePigObj?.content || '-- Loading script...'}</code>
              </pre>
            </div>

            <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
              <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-900">Processed Output Preview</h3>
                <button
                  type="button"
                  onClick={exportPigOutput}
                  disabled={!pigResult?.outputs}
                  className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium text-[#14532D] bg-emerald-50 border border-emerald-200 rounded-md cursor-pointer disabled:opacity-50"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export CSV
                </button>
              </div>
              <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap gap-1.5">
                {[
                  ['state', 'State Group'],
                  ['crop', 'Crop Group'],
                  ['seasonal', 'Season Group'],
                  ['cleaned', 'Cleaned Rows'],
                ].map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setPigPreviewTab(id as typeof pigPreviewTab)}
                    className={`px-2.5 py-1 text-xs font-medium rounded cursor-pointer ${
                      pigPreviewTab === id ? 'bg-[#14532D] text-white' : 'bg-white border border-slate-200 text-slate-700'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div className="overflow-auto max-h-[380px] flex-1">
                {!pigResult?.outputs ? (
                  <div className="p-8 text-center text-xs text-slate-500">Run Pig pipeline to inspect outputs.</div>
                ) : pigPreviewTab === 'state' ? (
                  <table className="w-full text-left border-collapse text-xs">
                    <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 font-semibold text-slate-600">
                      <tr>
                        <th className="py-2 px-3">State</th>
                        <th className="py-2 px-3 text-right">Area (Ha)</th>
                        <th className="py-2 px-3 text-right">Production (T)</th>
                        <th className="py-2 px-3 text-right">Yield</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {pigResult.outputs.stateSummary.map((s) => (
                        <tr key={s.state}>
                          <td className="py-2 px-3 font-medium text-slate-900">{s.state}</td>
                          <td className="py-2 px-3 text-right tabular-nums text-slate-600">{formatExactNumber(s.totalArea)}</td>
                          <td className="py-2 px-3 text-right font-semibold tabular-nums">{formatExactNumber(s.totalProduction)}</td>
                          <td className="py-2 px-3 text-right tabular-nums text-[#14532D]">{s.avgYield.toFixed(2)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : pigPreviewTab === 'crop' ? (
                  <table className="w-full text-left border-collapse text-xs">
                    <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 font-semibold text-slate-600">
                      <tr>
                        <th className="py-2 px-3">Crop</th>
                        <th className="py-2 px-3 text-right">States</th>
                        <th className="py-2 px-3 text-right">Production (T)</th>
                        <th className="py-2 px-3 text-right">Yield</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {pigResult.outputs.cropSummary.map((c) => (
                        <tr key={c.crop}>
                          <td className="py-2 px-3 font-medium text-slate-900">{c.crop}</td>
                          <td className="py-2 px-3 text-right tabular-nums">{c.stateCount}</td>
                          <td className="py-2 px-3 text-right font-semibold tabular-nums">{formatExactNumber(c.totalProduction)}</td>
                          <td className="py-2 px-3 text-right tabular-nums text-[#14532D]">{c.avgYield.toFixed(2)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : pigPreviewTab === 'seasonal' ? (
                  <table className="w-full text-left border-collapse text-xs">
                    <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 font-semibold text-slate-600">
                      <tr>
                        <th className="py-2 px-3">Season</th>
                        <th className="py-2 px-3 text-right">Crops</th>
                        <th className="py-2 px-3 text-right">Production (T)</th>
                        <th className="py-2 px-3 text-right">Yield</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {pigResult.outputs.seasonalSummary.map((sn) => (
                        <tr key={sn.season}>
                          <td className="py-2 px-3 font-medium text-slate-900">{sn.season}</td>
                          <td className="py-2 px-3 text-right tabular-nums">{sn.cropCount}</td>
                          <td className="py-2 px-3 text-right font-semibold tabular-nums">{formatExactNumber(sn.totalProduction)}</td>
                          <td className="py-2 px-3 text-right tabular-nums text-[#14532D]">{sn.avgYield.toFixed(2)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <table className="w-full text-left border-collapse text-xs">
                    <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 font-semibold text-slate-600">
                      <tr>
                        <th className="py-2 px-3">State</th>
                        <th className="py-2 px-3">District</th>
                        <th className="py-2 px-3">Crop</th>
                        <th className="py-2 px-3 text-right">Production</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {pigResult.outputs.cleanedPreview.map((r, i) => (
                        <tr key={i}>
                          <td className="py-2 px-3 font-medium text-slate-900">{r.State}</td>
                          <td className="py-2 px-3 text-slate-600">{r.District}</td>
                          <td className="py-2 px-3 text-slate-700">{r.Crop}</td>
                          <td className="py-2 px-3 text-right font-semibold tabular-nums">{formatExactNumber(r.Production)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: APACHE HIVEQL */}
      {activeTab === 'hive' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
              <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-3">
                <h3 className="text-sm font-semibold text-slate-900">HiveQL Query Editor (agri_analytics.crop_production)</h3>
                <button
                  type="button"
                  onClick={() => executeHiveQuery()}
                  disabled={hiveLoading}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-white bg-[#14532D] hover:bg-[#0B3322] rounded-lg cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" />
                  {hiveLoading ? 'Running...' : 'Execute HiveQL'}
                </button>
              </div>
              <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap gap-1.5">
                {HIVE_PRESET_QUERIES.map((pq) => (
                  <button
                    key={pq.id}
                    type="button"
                    onClick={() => {
                      setHiveQuery(pq.sql);
                      if (mode === 'demo') executeHiveQuery(pq.sql);
                    }}
                    className="px-2.5 py-1 text-[11px] font-medium bg-white border border-slate-200 hover:border-[#15803D] text-slate-700 rounded cursor-pointer"
                  >
                    {pq.label}
                  </button>
                ))}
              </div>
              <textarea
                value={hiveQuery}
                onChange={(e) => setHiveQuery(e.target.value)}
                rows={11}
                spellCheck={false}
                className="w-full p-4 bg-[#0B2519] text-emerald-100 font-mono text-xs leading-relaxed focus:outline-none resize-y"
              />
            </div>

            <div className="lg:col-span-4 space-y-4">
              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-200 flex items-center gap-2">
                  <Table2 className="w-4 h-4 text-[#15803D]" />
                  <h3 className="text-xs font-semibold text-slate-900">Table Schema: crop_production</h3>
                </div>
                <table className="w-full text-left border-collapse text-[11px]">
                  <tbody className="divide-y divide-slate-100">
                    {HIVE_SCHEMA.map((f) => (
                      <tr key={f.col}>
                        <td className="py-1.5 px-3 font-mono font-semibold text-[#14532D]">{f.col}</td>
                        <td className="py-1.5 px-3 font-mono text-slate-500">{f.type}</td>
                        <td className="py-1.5 px-3 text-slate-600">{f.desc}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-200 flex items-center gap-2">
                  <Clock className="w-4 h-4 text-[#15803D]" />
                  <h3 className="text-xs font-semibold text-slate-900">Query Execution History</h3>
                </div>
                <div className="max-h-[160px] overflow-y-auto divide-y divide-slate-100 text-[11px]">
                  {queryHistory.length === 0 ? (
                    <div className="p-3 text-slate-500">No queries executed yet.</div>
                  ) : (
                    queryHistory.map((h, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setHiveQuery(h.fullQuery)}
                        className="w-full text-left p-2.5 hover:bg-slate-50 cursor-pointer space-y-0.5"
                      >
                        <div className="flex justify-between font-mono text-[10px]">
                          <span className={h.status === 'Success' ? 'text-emerald-700 font-semibold' : 'text-red-600 font-semibold'}>
                            {h.status} ({h.rowCount} rows · {h.executionTimeMs} ms)
                          </span>
                          <span className="text-slate-400">{h.timestamp}</span>
                        </div>
                        <div className="font-mono text-slate-700 truncate">{h.querySnippet}</div>
                      </button>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Query Results */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">HiveQL Query Result</h3>
                {hiveResult?.success && (
                  <p className="text-xs text-slate-500 tabular-nums">
                    {hiveResult.engine} · {hiveResult.rowCount} rows · {hiveResult.executionTimeMs} ms
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  if (!hiveResult?.columns || !hiveResult?.rows) return;
                  downloadCsv(
                    'hive_query_output.csv',
                    hiveResult.columns,
                    hiveResult.rows.map((r) => hiveResult.columns!.map((c) => r[c] as string | number | null))
                  );
                }}
                disabled={!hiveResult?.success || !hiveResult.rows?.length}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#14532D] bg-emerald-50 border border-emerald-200 rounded-lg cursor-pointer disabled:opacity-50"
              >
                <Download className="w-3.5 h-3.5" />
                Download CSV
              </button>
            </div>

            {hiveResult && !hiveResult.success && (
              <div className="p-4 bg-red-50 text-xs text-red-800 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <span>{hiveResult.error}</span>
              </div>
            )}

            {hiveResult?.success && hiveResult.columns && hiveResult.rows && (
              <div className="overflow-x-auto max-h-[340px]">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 font-semibold text-slate-600">
                    <tr>
                      {hiveResult.columns.map((c) => (
                        <th key={c} className="py-2.5 px-4 whitespace-nowrap">{c}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {hiveResult.rows.map((row, idx) => (
                      <tr key={idx} className="hover:bg-slate-50">
                        {hiveResult.columns!.map((c) => {
                          const v = row[c];
                          const isNum = typeof v === 'number';
                          return (
                            <td
                              key={c}
                              className={`py-2 px-4 whitespace-nowrap ${
                                isNum ? 'font-mono tabular-nums text-slate-900' : 'font-medium text-slate-800'
                              }`}
                            >
                              {isNum ? v.toLocaleString('en-IN', { maximumFractionDigits: 3 }) : String(v ?? '')}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Repository .hql Files */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900">HiveQL Repository Scripts (/big-data/hive/)</h3>
              <button
                type="button"
                onClick={() => activeHqlObj && copyText('hql', activeHqlObj.content)}
                className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium bg-slate-100 hover:bg-slate-200 rounded-md cursor-pointer"
              >
                {copiedKey === 'hql' ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedKey === 'hql' ? 'Copied' : 'Copy'}
              </button>
            </div>
            <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap gap-1.5">
              {hqlScripts.map((f) => (
                <button
                  key={f.name}
                  type="button"
                  onClick={() => setSelectedHql(f.name)}
                  className={`px-2 py-1 text-[11px] font-mono rounded cursor-pointer ${
                    activeHqlObj?.name === f.name ? 'bg-[#14532D] text-white' : 'bg-white border border-slate-200 text-slate-700'
                  }`}
                >
                  {f.name}
                </button>
              ))}
            </div>
            <pre className="p-4 bg-[#0B2519] text-emerald-100 text-xs font-mono overflow-x-auto leading-relaxed">
              <code>{activeHqlObj?.content || '-- Loading HiveQL script...'}</code>
            </pre>
          </div>
        </div>
      )}

      {/* TAB 3: HDFS & HADOOP CLI COMMANDS */}
      {activeTab === 'cli' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h3 className="text-base font-semibold text-slate-900">HDFS Upload, Pig &amp; Hive Cluster Execution Commands</h3>
              <p className="text-xs text-slate-500 mt-0.5">From /big-data/commands/run_pipeline.sh</p>
            </div>
            <button
              type="button"
              onClick={() => cliScript && copyText('cli', cliScript.content)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
            >
              {copiedKey === 'cli' ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedKey === 'cli' ? 'Copied' : 'Copy Commands'}
            </button>
          </div>
          <pre className="p-5 bg-[#0B2519] text-emerald-100 text-xs font-mono overflow-x-auto leading-relaxed">
            <code>{cliScript?.content || '# Loading run_pipeline.sh...'}</code>
          </pre>
        </div>
      )}
    </div>
  );
};
