import React, { useState } from 'react';
import { Server, X, AlertCircle, CheckCircle2 } from 'lucide-react';
import type { BigDataConfig } from '../types/analytics';

interface BigDataModeModalProps {
  open: boolean;
  config: BigDataConfig;
  onClose: () => void;
  onSave: (config: BigDataConfig) => void;
}

export const BigDataModeModal: React.FC<BigDataModeModalProps> = ({
  open,
  config,
  onClose,
  onSave,
}) => {
  const [draft, setDraft] = useState<BigDataConfig>(config);
  const [testing, setTesting] = useState(false);
  const [diag, setDiag] = useState<{
    cli: Record<string, boolean>;
    endpoints: { webHdfsStatus: string; hiveStatus: string };
    clusterReady: boolean;
  } | null>(null);

  if (!open) return null;

  const testConnectivity = async () => {
    setTesting(true);
    setDiag(null);
    try {
      const resp = await fetch('/api/bigdata/check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          webHdfsUrl: draft.webHdfsUrl,
          hiveEndpoint: draft.hiveEndpoint,
        }),
      });
      const data = await resp.json();
      setDiag(data);
    } catch {
      setDiag(null);
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg overflow-hidden shadow-lg">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Server className="w-4 h-4 text-[#14532D]" />
            <h3 className="text-base font-semibold text-slate-900">Hadoop Big Data Environment Settings</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1 text-slate-400 hover:text-slate-700 rounded-md cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-xs">
          <p className="text-slate-600 leading-relaxed">
            Configure your live Hadoop HDFS NameNode and HiveServer2 / WebHCat endpoints for Big Data Mode. If no cluster is reachable, the platform reports the exact connection error rather than simulating execution.
          </p>

          <label className="block space-y-1">
            <span className="font-medium text-slate-700">WebHDFS NameNode URL</span>
            <input
              type="text"
              value={draft.webHdfsUrl}
              onChange={(e) => setDraft({ ...draft, webHdfsUrl: e.target.value })}
              placeholder="http://localhost:9870"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono text-xs focus:outline-none focus:ring-2 focus:ring-[#15803D]"
            />
          </label>

          <label className="block space-y-1">
            <span className="font-medium text-slate-700">HDFS Input Directory Path</span>
            <input
              type="text"
              value={draft.hdfsInputPath}
              onChange={(e) => setDraft({ ...draft, hdfsInputPath: e.target.value })}
              placeholder="/user/hadoop/crop_analysis/input"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono text-xs focus:outline-none focus:ring-2 focus:ring-[#15803D]"
            />
          </label>

          <label className="block space-y-1">
            <span className="font-medium text-slate-700">HiveServer2 / WebHCat REST Endpoint</span>
            <input
              type="text"
              value={draft.hiveEndpoint}
              onChange={(e) => setDraft({ ...draft, hiveEndpoint: e.target.value })}
              placeholder="http://localhost:50111/templeton/v1/status"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono text-xs focus:outline-none focus:ring-2 focus:ring-[#15803D]"
            />
          </label>

          <label className="block space-y-1">
            <span className="font-medium text-slate-700">Hadoop Execution User</span>
            <input
              type="text"
              value={draft.hadoopUser}
              onChange={(e) => setDraft({ ...draft, hadoopUser: e.target.value })}
              placeholder="hadoop"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono text-xs focus:outline-none focus:ring-2 focus:ring-[#15803D]"
            />
          </label>

          {diag && (
            <div
              className={`rounded-lg p-3.5 border space-y-1.5 ${
                diag.clusterReady ? 'bg-emerald-50 border-emerald-200 text-emerald-900' : 'bg-amber-50 border-amber-200 text-amber-900'
              }`}
            >
              <div className="flex items-center gap-2 font-semibold">
                {diag.clusterReady ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-amber-700" />
                )}
                <span>{diag.clusterReady ? 'Hadoop Cluster Detected' : 'No Active Hadoop Cluster Detected'}</span>
              </div>
              <div className="font-mono text-[11px] space-y-0.5 pt-1">
                <div>CLI Binaries — hdfs: {String(diag.cli.hdfs)} · pig: {String(diag.cli.pig)} · hive: {String(diag.cli.hive)} · beeline: {String(diag.cli.beeline)}</div>
                <div>WebHDFS: {diag.endpoints.webHdfsStatus}</div>
                <div>Hive Endpoint: {diag.endpoints.hiveStatus}</div>
              </div>
            </div>
          )}
        </div>

        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={testConnectivity}
            disabled={testing}
            className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
          >
            {testing ? 'Checking...' : 'Test Cluster Connection'}
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                onSave(draft);
                onClose();
              }}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#14532D] hover:bg-[#0B3322] rounded-lg transition-colors cursor-pointer"
            >
              Save Configuration
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
