import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowUpDown,
  CheckCircle2,
  Download,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Upload,
} from 'lucide-react';
import type { AnalyticsData, CropRecord, DatasetStats } from '../types/analytics';
import { downloadCsv, formatExactNumber } from '../utils/formatters';

interface DatasetViewProps {
  analytics: AnalyticsData;
  datasetStats: DatasetStats;
  isDemo: boolean;
  sourceName: string;
  enrichmentSourceName: string;
  onUploadCsv: (
    csvText: string,
    filename: string,
    columnMapping?: Record<string, string>
  ) => Promise<{ ok: boolean; error?: string; headers?: string[] }>;
  onUploadEnrichment: (csvText: string, filename: string) => Promise<void>;
  onResetDemo: () => Promise<void>;
}

const CANONICAL_FIELDS = [
  { key: 'State', required: true },
  { key: 'District', required: true },
  { key: 'Crop_Year', required: true },
  { key: 'Season', required: true },
  { key: 'Crop', required: true },
  { key: 'Area', required: true },
  { key: 'Production', required: true },
  { key: 'Yield', required: false },
];

export const DatasetView: React.FC<DatasetViewProps> = ({
  analytics,
  datasetStats,
  isDemo,
  sourceName,
  enrichmentSourceName,
  onUploadCsv,
  onUploadEnrichment,
  onResetDemo,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const enrichInputRef = useRef<HTMLInputElement>(null);
  const [uploadStatus, setUploadStatus] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [uploading, setUploading] = useState(false);

  // Configurable Column Mapping UI when a non-standard CSV is uploaded
  const [pendingCsv, setPendingCsv] = useState<{ text: string; filename: string; headers: string[] } | null>(null);
  const [mappingDraft, setMappingDraft] = useState<Record<string, string>>({});

  const [searchTerm, setSearchTerm] = useState('');
  const [stateFilter, setStateFilter] = useState('All');
  const [cropFilter, setCropFilter] = useState('All');
  const [sortKey, setSortKey] = useState<keyof CropRecord>('Production');
  const [sortAsc, setSortAsc] = useState(false);
  const [page, setPage] = useState(1);
  const pageSize = 20;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setUploadStatus(null);
    setPendingCsv(null);
    try {
      const text = await file.text();
      const res = await onUploadCsv(text, file.name);
      if (res.ok) {
        setUploadStatus({ type: 'success', message: `Validated and loaded "${file.name}".` });
        setPage(1);
      } else if (res.headers && res.headers.length > 0) {
        setPendingCsv({ text, filename: file.name, headers: res.headers });
        const initMap: Record<string, string> = {};
        for (const f of CANONICAL_FIELDS) {
          const match = res.headers.find((h) => h.toLowerCase().includes(f.key.toLowerCase()));
          if (match) initMap[f.key] = match;
        }
        setMappingDraft(initMap);
        setUploadStatus({
          type: 'error',
          message: `Column mismatch detected in "${file.name}". Map your CSV columns below and click Apply Mapping.`,
        });
      } else {
        setUploadStatus({ type: 'error', message: res.error || 'CSV validation failed.' });
      }
    } catch (err) {
      setUploadStatus({ type: 'error', message: (err as Error).message });
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const applyCustomMapping = async () => {
    if (!pendingCsv) return;
    setUploading(true);
    const res = await onUploadCsv(pendingCsv.text, pendingCsv.filename, mappingDraft);
    setUploading(false);
    if (res.ok) {
      setPendingCsv(null);
      setUploadStatus({ type: 'success', message: `Loaded "${pendingCsv.filename}" with custom column mapping.` });
      setPage(1);
    } else {
      setUploadStatus({ type: 'error', message: res.error || 'Mapped columns are still invalid.' });
    }
  };

  const handleEnrichmentFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    await onUploadEnrichment(text, file.name);
    setUploadStatus({
      type: 'success',
      message: `Loaded Agricultural Context Enrichment file "${file.name}".`,
    });
    if (enrichInputRef.current) enrichInputRef.current.value = '';
  };

  const filteredRecords = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const list = analytics.records.filter((r) => {
      if (stateFilter !== 'All' && r.State !== stateFilter) return false;
      if (cropFilter !== 'All' && r.Crop !== cropFilter) return false;
      if (!q) return true;
      return (
        r.State.toLowerCase().includes(q) ||
        r.District.toLowerCase().includes(q) ||
        r.Crop.toLowerCase().includes(q) ||
        r.Season.toLowerCase().includes(q) ||
        String(r.Crop_Year).includes(q)
      );
    });

    return [...list].sort((a, b) => {
      const va = a[sortKey];
      const vb = b[sortKey];
      if (typeof va === 'number' && typeof vb === 'number') {
        return sortAsc ? va - vb : vb - va;
      }
      return sortAsc ? String(va).localeCompare(String(vb)) : String(vb).localeCompare(String(va));
    });
  }, [analytics.records, searchTerm, stateFilter, cropFilter, sortKey, sortAsc]);

  const totalPages = Math.max(1, Math.ceil(filteredRecords.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const pageRows = filteredRecords.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const toggleSort = (key: keyof CropRecord) => {
    if (sortKey === key) setSortAsc(!sortAsc);
    else {
      setSortKey(key);
      setSortAsc(false);
    }
  };

  const missingTotal = Object.values(datasetStats.missingByColumn).reduce((a, b) => a + b, 0);
  const yearsRange =
    analytics.filters.years.length > 0
      ? `${analytics.filters.years[0]}–${analytics.filters.years[analytics.filters.years.length - 1]}`
      : 'N/A';

  return (
    <div className="space-y-6">
      {/* Header & Upload Actions */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Dataset Management, Schema Mapping &amp; Enrichment</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Provenance: <span className="font-semibold text-[#14532D]">{isDemo ? 'DEMO DATA' : 'UPLOADED CSV'}</span> ·{' '}
            <span className="font-mono">{sourceName}</span> · Units: Area (Hectares), Production (Tonnes), Yield (T/Ha) · Coverage: {yearsRange}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <input ref={fileInputRef} type="file" accept=".csv,text/csv" onChange={handleFileChange} className="hidden" />
          <input ref={enrichInputRef} type="file" accept=".csv,text/csv" onChange={handleEnrichmentFile} className="hidden" />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#14532D] hover:bg-[#0B3322] rounded-lg cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            {uploading ? 'Validating...' : 'Upload Crop CSV'}
          </button>

          <button
            type="button"
            onClick={() => enrichInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Upload Context CSV
          </button>

          <button
            type="button"
            onClick={() =>
              downloadCsv(
                `cleaned_${sourceName.replace(/\.csv$/i, '')}.csv`,
                ['State', 'District', 'Crop_Year', 'Season', 'Crop', 'Area', 'Production', 'Yield'],
                filteredRecords.map((r) => [
                  r.State,
                  r.District,
                  r.Crop_Year,
                  r.Season,
                  r.Crop,
                  r.Area,
                  r.Production,
                  r.Yield,
                ])
              )
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#14532D] bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 rounded-lg cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Download Cleaned CSV
          </button>

          {!isDemo && (
            <button
              type="button"
              onClick={onResetDemo}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Demo
            </button>
          )}
        </div>
      </section>

      {uploadStatus && (
        <section
          className={`rounded-xl p-4 border flex items-start gap-3 text-xs ${
            uploadStatus.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-red-50 border-red-200 text-red-900'
          }`}
        >
          {uploadStatus.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
          )}
          <div>
            <p className="font-semibold">{uploadStatus.type === 'success' ? 'Success' : 'Attention Required'}</p>
            <p className="mt-0.5">{uploadStatus.message}</p>
          </div>
        </section>
      )}

      {/* Configurable Column Mapper */}
      {pendingCsv && (
        <section className="bg-white border border-amber-300 rounded-xl p-5 space-y-4">
          <h3 className="text-sm font-semibold text-slate-900">
            Configurable Column Mapping — {pendingCsv.filename}
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {CANONICAL_FIELDS.map((field) => (
              <label key={field.key} className="block space-y-1 text-xs">
                <span className="font-medium text-slate-700">
                  {field.key} {field.required ? '*' : '(Optional)'}
                </span>
                <select
                  value={mappingDraft[field.key] || ''}
                  onChange={(e) => setMappingDraft({ ...mappingDraft, [field.key]: e.target.value })}
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white"
                >
                  <option value="">-- Select Column --</option>
                  {pendingCsv.headers.map((h) => (
                    <option key={h} value={h}>
                      {h}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setPendingCsv(null)}
              className="px-3 py-1.5 text-xs text-slate-600 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={applyCustomMapping}
              className="px-4 py-1.5 text-xs font-semibold text-white bg-[#14532D] rounded-lg cursor-pointer"
            >
              Apply Column Mapping
            </button>
          </div>
        </section>
      )}

      {/* Dataset Health KPIs */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Raw Rows / Columns</p>
          <p className="text-xl font-bold text-slate-900 mt-1 tabular-nums">
            {datasetStats.rawRowCount} / {datasetStats.headers.length}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {datasetStats.hasYieldColumn ? 'Yield column provided' : 'Yield computed from Prod/Area'}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Cleaned Valid Records</p>
          <p className="text-xl font-bold text-[#14532D] mt-1 tabular-nums">{datasetStats.cleanedRowCount}</p>
          <p className="text-xs text-slate-500 mt-1">Active across dashboard</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Missing Cell Values</p>
          <p className="text-xl font-bold text-amber-700 mt-1 tabular-nums">{missingTotal}</p>
          <p className="text-xs text-slate-500 mt-1">{datasetStats.invalidRowCount} invalid rows removed</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Duplicate Records</p>
          <p className="text-xl font-bold text-amber-700 mt-1 tabular-nums">{datasetStats.duplicateCount}</p>
          <p className="text-xs text-slate-500 mt-1">Deduplicated</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500">Context Enrichment</p>
          <p className="text-sm font-bold text-slate-900 mt-1.5 truncate">
            {enrichmentSourceName || 'None loaded'}
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            {analytics.enrichmentJoined.length} states matched
          </p>
        </div>
      </section>

      {/* Missing Values Breakdown */}
      <section className="bg-white border border-slate-200 rounded-xl p-5">
        <h3 className="text-sm font-semibold text-slate-900 mb-3">Column Quality &amp; Missing Value Diagnostics</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
          {Object.entries(datasetStats.missingByColumn).map(([col, count]) => (
            <div key={col} className="border border-slate-200 rounded-lg p-2.5 bg-slate-50">
              <div className="text-xs font-mono font-semibold text-slate-800 truncate">{col}</div>
              <div className={`text-xs mt-1 tabular-nums ${count > 0 ? 'text-amber-700 font-semibold' : 'text-emerald-700'}`}>
                {count} missing
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Records Preview Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900">Agricultural Records Explorer</h3>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">{filteredRecords.length} matching records</p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setPage(1);
                }}
                placeholder="Search state, district, crop..."
                className="pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg"
              />
            </div>
            <select
              value={stateFilter}
              onChange={(e) => {
                setStateFilter(e.target.value);
                setPage(1);
              }}
              className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
            >
              <option value="All">All States</option>
              {analytics.filters.states.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
            <select
              value={cropFilter}
              onChange={(e) => {
                setCropFilter(e.target.value);
                setPage(1);
              }}
              className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
            >
              <option value="All">All Crops</option>
              {analytics.filters.crops.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 font-semibold text-slate-600">
                {(
                  [
                    ['State', 'State', false],
                    ['District', 'District', false],
                    ['Crop_Year', 'Year', true],
                    ['Season', 'Season', false],
                    ['Crop', 'Crop', false],
                    ['Area', 'Area (Ha)', true],
                    ['Production', 'Production (T)', true],
                    ['Yield', 'Yield (T/Ha)', true],
                  ] as [keyof CropRecord, string, boolean][]
                ).map(([k, label, alignRight]) => (
                  <th key={k} className={`py-2.5 px-4 ${alignRight ? 'text-right' : 'text-left'}`}>
                    <button type="button" onClick={() => toggleSort(k)} className="inline-flex items-center gap-1 cursor-pointer">
                      {label}
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pageRows.map((r, idx) => (
                <tr key={idx} className="hover:bg-slate-50">
                  <td className="py-2 px-4 font-medium text-slate-900">{r.State}</td>
                  <td className="py-2 px-4 text-slate-600">{r.District}</td>
                  <td className="py-2 px-4 text-right tabular-nums text-slate-600">{r.Crop_Year}</td>
                  <td className="py-2 px-4 text-slate-600">{r.Season}</td>
                  <td className="py-2 px-4 font-medium text-slate-800">{r.Crop}</td>
                  <td className="py-2 px-4 text-right tabular-nums text-slate-600">{formatExactNumber(r.Area)}</td>
                  <td className="py-2 px-4 text-right font-semibold tabular-nums text-slate-900">
                    {formatExactNumber(r.Production)}
                  </td>
                  <td className="py-2 px-4 text-right font-medium tabular-nums text-[#14532D]">{r.Yield.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="px-5 py-3 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600">
          <span className="tabular-nums">Page {currentPage} of {totalPages}</span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={currentPage <= 1}
              className="px-3 py-1 border border-slate-200 rounded hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
            >
              Previous
            </button>
            <button
              type="button"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage >= totalPages}
              className="px-3 py-1 border border-slate-200 rounded hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
            >
              Next
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
