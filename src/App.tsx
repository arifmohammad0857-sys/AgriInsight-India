import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  CloudSun,
  FileSpreadsheet,
  FileText,
  Layers,
  LayoutDashboard,
  Map as MapIcon,
  MapPin,
  Menu,
  Settings,
  Sprout,
  Terminal,
  Wheat,
  X,
} from 'lucide-react';
import type {
  AnalyticsData,
  BigDataConfig,
  BigDataScripts,
  DatasetStats,
  ExecutionMode,
  NavPage,
} from './types/analytics';
import { OverviewView } from './components/OverviewView';
import { StateWiseView } from './components/StateWiseView';
import { CropWiseView } from './components/CropWiseView';
import { SeasonalView } from './components/SeasonalView';
import { StabilityView } from './components/StabilityView';
import { DiversificationView } from './components/DiversificationView';
import { IndiaMapView } from './components/IndiaMapView';
import { BigDataLabView } from './components/BigDataLabView';
import { DatasetView } from './components/DatasetView';
import { ReportsView } from './components/ReportsView';
import { BigDataModeModal } from './components/BigDataModeModal';

const NAV_ITEMS: { id: NavPage; label: string; group: 'analytics' | 'data'; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'overview', label: 'National Overview', group: 'analytics', icon: LayoutDashboard },
  { id: 'states', label: 'State Performance', group: 'analytics', icon: MapPin },
  { id: 'crops', label: 'Crop Productivity', group: 'analytics', icon: Wheat },
  { id: 'seasonal', label: 'Seasonal Analysis', group: 'analytics', icon: CloudSun },
  { id: 'stability', label: 'Risk & Stability', group: 'analytics', icon: Activity },
  { id: 'diversification', label: 'Diversification', group: 'analytics', icon: Layers },
  { id: 'map', label: 'India Agri Map', group: 'analytics', icon: MapIcon },
  { id: 'bigdata', label: 'Pig & Hive Lab', group: 'analytics', icon: Terminal },
  { id: 'dataset', label: 'Dataset & Enrichment', group: 'data', icon: FileSpreadsheet },
  { id: 'reports', label: 'Reports & Export', group: 'data', icon: FileText },
];

export default function App() {
  const [activePage, setActivePage] = useState<NavPage>('overview');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [mode, setMode] = useState<ExecutionMode>('demo');
  const [configModalOpen, setConfigModalOpen] = useState(false);
  const [bigDataConfig, setBigDataConfig] = useState<BigDataConfig>({
    webHdfsUrl: 'http://localhost:9870',
    hdfsInputPath: '/user/hadoop/crop_analysis/input',
    hiveEndpoint: 'http://localhost:50111/templeton/v1/status',
    hadoopUser: 'hadoop',
  });

  const [activeCsv, setActiveCsv] = useState<string>('');
  const [enrichmentCsv, setEnrichmentCsv] = useState<string>('');
  const [columnMapping, setColumnMapping] = useState<Record<string, string> | undefined>(undefined);
  const [isDemo, setIsDemo] = useState<boolean>(true);
  const [sourceName, setSourceName] = useState<string>('india_crop_production_demo.csv');
  const [enrichmentSourceName, setEnrichmentSourceName] = useState<string>('india_agri_context_demo.csv');
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [datasetStats, setDatasetStats] = useState<DatasetStats | null>(null);
  const [scripts, setScripts] = useState<BigDataScripts | null>(null);

  const [selectedYear, setSelectedYear] = useState<string>('All');
  const [selectedSeason, setSelectedSeason] = useState<string>('All');
  const [selectedState, setSelectedState] = useState<string>('All');
  const [selectedCrop, setSelectedCrop] = useState<string>('All');

  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const loadDemoDataset = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [demoResp, scriptsResp] = await Promise.all([
        fetch('/api/dataset/demo'),
        fetch('/api/scripts'),
      ]);
      const demoData = await demoResp.json();
      if (!demoResp.ok || !demoData.valid) {
        throw new Error(demoData.error || 'Failed to load demo dataset');
      }
      if (scriptsResp.ok) {
        setScripts(await scriptsResp.json());
      }
      setActiveCsv(demoData.rawCsv);
      setEnrichmentCsv(demoData.rawEnrichmentCsv || '');
      setColumnMapping(undefined);
      setIsDemo(true);
      setSourceName(demoData.sourceName);
      setEnrichmentSourceName(demoData.enrichmentSourceName || '');
      setDatasetStats(demoData.datasetStats);
      setAnalytics(demoData.analytics);
      setSelectedYear('All');
      setSelectedSeason('All');
      setSelectedState('All');
      setSelectedCrop('All');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDemoDataset();
  }, [loadDemoDataset]);

  const runFilteredAnalysis = useCallback(
    async (
      csvText: string,
      enrichText: string,
      colMap: Record<string, string> | undefined,
      yearVal: string,
      seasonVal: string,
      stateVal: string,
      cropVal: string,
      demoFlag: boolean,
      srcName: string
    ) => {
      if (!csvText) return;
      try {
        const resp = await fetch('/api/dataset/analyze', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            csv: csvText,
            enrichmentCsv: enrichText,
            columnMapping: colMap,
            isDemo: demoFlag,
            sourceName: srcName,
            filters: {
              year: yearVal !== 'All' ? Number(yearVal) : null,
              season: seasonVal !== 'All' ? seasonVal : null,
              state: stateVal !== 'All' ? stateVal : null,
              crop: cropVal !== 'All' ? cropVal : null,
            },
          }),
        });
        const data = await resp.json();
        if (!resp.ok || !data.valid) {
          setError(data.error || 'Failed to compute analytics.');
          return;
        }
        setAnalytics(data.analytics);
        setDatasetStats(data.datasetStats);
      } catch (err) {
        setError((err as Error).message);
      }
    },
    []
  );

  const handleYearChange = (y: string) => {
    setSelectedYear(y);
    runFilteredAnalysis(activeCsv, enrichmentCsv, columnMapping, y, selectedSeason, selectedState, selectedCrop, isDemo, sourceName);
  };

  const handleSeasonChange = (s: string) => {
    setSelectedSeason(s);
    runFilteredAnalysis(activeCsv, enrichmentCsv, columnMapping, selectedYear, s, selectedState, selectedCrop, isDemo, sourceName);
  };

  const handleStateChange = (st: string) => {
    setSelectedState(st);
    runFilteredAnalysis(activeCsv, enrichmentCsv, columnMapping, selectedYear, selectedSeason, st, selectedCrop, isDemo, sourceName);
  };

  const handleCropChange = (c: string) => {
    setSelectedCrop(c);
    runFilteredAnalysis(activeCsv, enrichmentCsv, columnMapping, selectedYear, selectedSeason, selectedState, c, isDemo, sourceName);
  };

  const handleResetFilters = () => {
    setSelectedYear('All');
    setSelectedSeason('All');
    setSelectedState('All');
    setSelectedCrop('All');
    runFilteredAnalysis(activeCsv, enrichmentCsv, columnMapping, 'All', 'All', 'All', 'All', isDemo, sourceName);
  };

  const handleUploadCsv = async (
    csvText: string,
    filename: string,
    customMap?: Record<string, string>
  ) => {
    try {
      const resp = await fetch('/api/dataset/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          csv: csvText,
          enrichmentCsv,
          columnMapping: customMap,
          isDemo: false,
          sourceName: filename,
          filters: {},
        }),
      });
      const data = await resp.json();
      if (!resp.ok || !data.valid) {
        return { ok: false, error: data.error || 'Invalid CSV schema', headers: data.headers };
      }
      setActiveCsv(csvText);
      setColumnMapping(customMap);
      setIsDemo(false);
      setSourceName(filename);
      setDatasetStats(data.datasetStats);
      setAnalytics(data.analytics);
      setSelectedYear('All');
      setSelectedSeason('All');
      setSelectedState('All');
      setSelectedCrop('All');
      return { ok: true };
    } catch (err) {
      return { ok: false, error: (err as Error).message };
    }
  };

  const handleUploadEnrichment = async (csvText: string, filename: string) => {
    setEnrichmentCsv(csvText);
    setEnrichmentSourceName(filename);
    await runFilteredAnalysis(
      activeCsv,
      csvText,
      columnMapping,
      selectedYear,
      selectedSeason,
      selectedState,
      selectedCrop,
      isDemo,
      sourceName
    );
  };

  const currentNavLabel = NAV_ITEMS.find((n) => n.id === activePage)?.label || 'National Overview';

  return (
    <div className="min-h-screen flex bg-[#F4F7F5] text-slate-900">
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Collapsible Dark Forest Green Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-40 h-screen bg-[#0B3322] text-white flex flex-col justify-between shrink-0 transition-all duration-200 ${
          sidebarCollapsed ? 'lg:w-[72px] w-64' : 'w-64'
        } ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        <div className="p-4 space-y-5 overflow-y-auto">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-[#15803D] flex items-center justify-center shrink-0">
                <Sprout className="w-4 h-4 text-white" />
              </div>
              {!sidebarCollapsed && (
                <div className="min-w-0">
                  <span className="text-sm font-bold tracking-tight block leading-tight truncate">
                    AgriInsight India
                  </span>
                  <span className="text-[11px] text-emerald-200/80 block truncate">Pig &amp; Hive Analytics</span>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
              aria-label="Toggle sidebar"
              className="hidden lg:inline-flex p-1 text-emerald-200 hover:text-white rounded cursor-pointer"
            >
              {sidebarCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close navigation menu"
              className="lg:hidden p-1 text-emerald-200 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <nav className="space-y-1" aria-label="Primary Sidebar">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activePage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  title={item.label}
                  onClick={() => {
                    setActivePage(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium transition-colors text-left cursor-pointer ${
                    isActive
                      ? 'bg-[#15803D] text-white font-semibold'
                      : 'text-emerald-100/85 hover:bg-white/10 hover:text-white'
                  } ${sidebarCollapsed ? 'lg:justify-center lg:px-2' : ''}`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Execution Mode & Cluster Config */}
        <div className="p-3.5 border-t border-white/10 space-y-2.5">
          {!sidebarCollapsed && (
            <div className="space-y-1.5">
              <p className="text-[11px] font-medium text-emerald-200/80">Execution Mode</p>
              <div className="grid grid-cols-2 gap-1 p-1 bg-black/25 rounded-lg">
                <button
                  type="button"
                  onClick={() => setMode('demo')}
                  className={`py-1.5 text-[11px] font-medium rounded-md transition-colors cursor-pointer ${
                    mode === 'demo' ? 'bg-[#15803D] text-white font-semibold' : 'text-emerald-200 hover:text-white'
                  }`}
                >
                  Demo Mode
                </button>
                <button
                  type="button"
                  onClick={() => setMode('bigdata')}
                  className={`py-1.5 text-[11px] font-medium rounded-md transition-colors cursor-pointer ${
                    mode === 'bigdata' ? 'bg-[#15803D] text-white font-semibold' : 'text-emerald-200 hover:text-white'
                  }`}
                >
                  Big Data
                </button>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => setConfigModalOpen(true)}
            title="Hadoop Cluster Config"
            className={`w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-emerald-100 bg-white/10 hover:bg-white/15 rounded-lg transition-colors cursor-pointer ${
              sidebarCollapsed ? 'lg:px-2' : ''
            }`}
          >
            <Settings className="w-3.5 h-3.5 shrink-0" />
            {!sidebarCollapsed && <span>Hadoop Config</span>}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 bg-white border-b border-slate-200 px-5 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 text-slate-600 hover:text-slate-900 rounded-lg border border-slate-200 cursor-pointer"
            >
              <Menu className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2 text-sm min-w-0">
              <BarChart3 className="w-4 h-4 text-[#14532D] shrink-0 hidden sm:block" />
              <span className="font-semibold text-slate-900 truncate">{currentNavLabel}</span>
              <span className="text-slate-300 hidden md:inline" aria-hidden="true">/</span>
              <span className="text-xs text-slate-500 truncate hidden md:inline">
                {isDemo ? 'DEMO DATA' : 'Uploaded CSV'} · {sourceName}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setActivePage('reports')}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#14532D] hover:bg-[#0B3322] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Export Reports
            </button>
          </div>
        </header>

        <main className="flex-1 p-5 lg:p-8 max-w-[1440px] w-full mx-auto">
          {loading ? (
            <div className="space-y-6">
              <div className="h-44 bg-white border border-slate-200 rounded-xl animate-pulse" />
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {Array.from({ length: 8 }).map((_, i) => (
                  <div key={i} className="h-24 bg-white border border-slate-200 rounded-xl animate-pulse" />
                ))}
              </div>
            </div>
          ) : error ? (
            <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-sm text-red-900 space-y-3">
              <p className="font-semibold">Unable to load AgriInsight India analytics</p>
              <p className="text-xs">{error}</p>
              <button
                type="button"
                onClick={loadDemoDataset}
                className="px-4 py-2 text-xs font-semibold text-white bg-red-700 hover:bg-red-800 rounded-lg cursor-pointer"
              >
                Retry Loading Demo Dataset
              </button>
            </div>
          ) : (
            analytics &&
            datasetStats && (
              <>
                {activePage === 'overview' && (
                  <OverviewView
                    analytics={analytics}
                    isDemo={isDemo}
                    sourceName={sourceName}
                    enrichmentSourceName={enrichmentSourceName}
                    mode={mode}
                    selectedYear={selectedYear}
                    selectedSeason={selectedSeason}
                    selectedState={selectedState}
                    selectedCrop={selectedCrop}
                    onYearChange={handleYearChange}
                    onSeasonChange={handleSeasonChange}
                    onStateChange={handleStateChange}
                    onCropChange={handleCropChange}
                    onResetFilters={handleResetFilters}
                    onNavigate={(p) => setActivePage(p)}
                  />
                )}
                {activePage === 'states' && <StateWiseView analytics={analytics} />}
                {activePage === 'crops' && <CropWiseView analytics={analytics} />}
                {activePage === 'seasonal' && <SeasonalView analytics={analytics} />}
                {activePage === 'stability' && <StabilityView analytics={analytics} />}
                {activePage === 'diversification' && <DiversificationView analytics={analytics} />}
                {activePage === 'map' && <IndiaMapView analytics={analytics} />}
                {activePage === 'bigdata' && (
                  <BigDataLabView
                    activeCsv={activeCsv}
                    columnMapping={columnMapping}
                    mode={mode}
                    bigDataConfig={bigDataConfig}
                    scripts={scripts}
                  />
                )}
                {activePage === 'dataset' && (
                  <DatasetView
                    analytics={analytics}
                    datasetStats={datasetStats}
                    isDemo={isDemo}
                    sourceName={sourceName}
                    enrichmentSourceName={enrichmentSourceName}
                    onUploadCsv={handleUploadCsv}
                    onUploadEnrichment={handleUploadEnrichment}
                    onResetDemo={loadDemoDataset}
                  />
                )}
                {activePage === 'reports' && (
                  <ReportsView
                    analytics={analytics}
                    isDemo={isDemo}
                    sourceName={sourceName}
                    mode={mode}
                  />
                )}
              </>
            )
          )}
        </main>
      </div>

      <BigDataModeModal
        open={configModalOpen}
        config={bigDataConfig}
        onClose={() => setConfigModalOpen(false)}
        onSave={setBigDataConfig}
      />
    </div>
  );
}
