import { spawn } from 'child_process';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DEMO_CSV_PATH = path.join(__dirname, 'big-data', 'sample_data', 'india_crop_production_demo.csv');
const DEMO_ENRICHMENT_PATH = path.join(__dirname, 'big-data', 'sample_data', 'india_agri_context_demo.csv');
const ANALYZER_PY_PATH = path.join(__dirname, 'backend', 'analyzer.py');

function runPythonAnalyzer(payload: Record<string, unknown>): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    const py = spawn('python3', [ANALYZER_PY_PATH], {
      cwd: __dirname,
      stdio: ['pipe', 'pipe', 'pipe'],
    });

    let stdout = '';
    let stderr = '';

    py.stdout.on('data', (chunk) => {
      stdout += chunk.toString();
    });

    py.stderr.on('data', (chunk) => {
      stderr += chunk.toString();
    });

    py.on('error', (err) => {
      reject(new Error(`Failed to start Python analytics engine: ${err.message}`));
    });

    py.on('close', (code) => {
      if (code !== 0) {
        reject(new Error(stderr || `Python analyzer exited with code ${code}`));
        return;
      }
      try {
        resolve(JSON.parse(stdout));
      } catch (e) {
        reject(new Error(`Invalid JSON from Python analyzer: ${(e as Error).message}`));
      }
    });

    py.stdin.write(JSON.stringify(payload));
    py.stdin.end();
  });
}

function checkCommandExists(cmd: string): Promise<boolean> {
  return new Promise((resolve) => {
    const proc = spawn('which', [cmd]);
    proc.on('close', (code) => resolve(code === 0));
    proc.on('error', () => resolve(false));
  });
}

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT || 3000);

  app.use(express.json({ limit: '25mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', runtime: 'Express + Python 3 AgriInsight Engine' });
  });

  app.get('/api/scripts', (_req, res) => {
    try {
      const pigDir = path.join(__dirname, 'big-data', 'pig');
      const hiveDir = path.join(__dirname, 'big-data', 'hive');
      const cmdDir = path.join(__dirname, 'big-data', 'commands');

      const readDirFiles = (dir: string, ext: string) =>
        fs
          .readdirSync(dir)
          .filter((f) => f.endsWith(ext))
          .sort()
          .map((name) => ({
            name,
            content: fs.readFileSync(path.join(dir, name), 'utf-8'),
          }));

      res.json({
        pig: readDirFiles(pigDir, '.pig'),
        hive: readDirFiles(hiveDir, '.hql'),
        commands: readDirFiles(cmdDir, '.sh'),
      });
    } catch (err) {
      res.status(500).json({ error: `Failed to read Big Data scripts: ${(err as Error).message}` });
    }
  });

  app.get('/api/dataset/demo', async (_req, res) => {
    try {
      const csvText = fs.readFileSync(DEMO_CSV_PATH, 'utf-8');
      const enrichmentCsv = fs.existsSync(DEMO_ENRICHMENT_PATH)
        ? fs.readFileSync(DEMO_ENRICHMENT_PATH, 'utf-8')
        : '';
      const result = await runPythonAnalyzer({
        action: 'analyze',
        csv: csvText,
        enrichmentCsv,
      });
      res.json({
        ...result,
        isDemo: true,
        sourceName: 'india_crop_production_demo.csv',
        enrichmentSourceName: enrichmentCsv ? 'india_agri_context_demo.csv' : '',
        rawCsv: csvText,
        rawEnrichmentCsv: enrichmentCsv,
      });
    } catch (err) {
      res.status(500).json({ valid: false, error: (err as Error).message });
    }
  });

  app.post('/api/dataset/analyze', async (req, res) => {
    try {
      const { csv, enrichmentCsv, columnMapping, filters, sourceName, isDemo } = req.body as {
        csv?: string;
        enrichmentCsv?: string;
        columnMapping?: Record<string, string>;
        filters?: Record<string, unknown>;
        sourceName?: string;
        isDemo?: boolean;
      };
      const csvText = csv && csv.trim() ? csv : fs.readFileSync(DEMO_CSV_PATH, 'utf-8');
      const enrichText =
        enrichmentCsv !== undefined
          ? enrichmentCsv
          : fs.existsSync(DEMO_ENRICHMENT_PATH)
          ? fs.readFileSync(DEMO_ENRICHMENT_PATH, 'utf-8')
          : '';

      const result = await runPythonAnalyzer({
        action: 'analyze',
        csv: csvText,
        enrichmentCsv: enrichText,
        columnMapping,
        filters: filters || {},
      });
      if (!result.valid) {
        res.status(400).json(result);
        return;
      }
      res.json({
        ...result,
        isDemo: Boolean(isDemo),
        sourceName: sourceName || 'india_crop_production_demo.csv',
      });
    } catch (err) {
      res.status(500).json({ valid: false, error: (err as Error).message });
    }
  });

  app.post('/api/pig/run', async (req, res) => {
    try {
      const { csv, columnMapping, mode, webHdfsUrl, hdfsPath } = req.body as {
        csv?: string;
        columnMapping?: Record<string, string>;
        mode?: 'demo' | 'bigdata';
        webHdfsUrl?: string;
        hdfsPath?: string;
      };

      if (mode === 'bigdata') {
        const [hasHdfs, hasPig] = await Promise.all([
          checkCommandExists('hdfs'),
          checkCommandExists('pig'),
        ]);

        let webHdfsReachable = false;
        let webHdfsError = '';
        if (webHdfsUrl) {
          try {
            const target = `${webHdfsUrl.replace(/\/$/, '')}/webhdfs/v1/?op=LISTSTATUS`;
            const controller = new AbortController();
            const timeout = setTimeout(() => controller.abort(), 3500);
            const resp = await fetch(target, { signal: controller.signal });
            clearTimeout(timeout);
            webHdfsReachable = resp.ok;
            if (!resp.ok) {
              webHdfsError = `WebHDFS responded with HTTP ${resp.status}`;
            }
          } catch (e) {
            webHdfsError = (e as Error).message;
          }
        }

        if (!hasHdfs || !hasPig) {
          res.status(503).json({
            valid: false,
            simulated: false,
            error:
              `Big Data cluster binaries not available on host (` +
              `hdfs CLI: ${hasHdfs ? 'found' : 'missing'}, ` +
              `pig CLI: ${hasPig ? 'found' : 'missing'}, ` +
              `WebHDFS ${webHdfsUrl || 'unconfigured'}: ${webHdfsReachable ? 'reachable' : webHdfsError || 'unreachable'}). ` +
              `Run big-data/commands/run_pipeline.sh on your Hadoop node (${hdfsPath || '/user/hadoop/crop_analysis/input'}) or switch to Demo Mode.`,
          });
          return;
        }
      }

      const csvText = csv && csv.trim() ? csv : fs.readFileSync(DEMO_CSV_PATH, 'utf-8');
      const result = await runPythonAnalyzer({ action: 'pig', csv: csvText, columnMapping });
      res.json(result);
    } catch (err) {
      res.status(500).json({ valid: false, error: (err as Error).message });
    }
  });

  app.post('/api/hive/query', async (req, res) => {
    try {
      const { csv, columnMapping, query, mode, hiveEndpoint } = req.body as {
        csv?: string;
        columnMapping?: Record<string, string>;
        query?: string;
        mode?: 'demo' | 'bigdata';
        hiveEndpoint?: string;
      };

      if (mode === 'bigdata') {
        const [hasHive, hasBeeline] = await Promise.all([
          checkCommandExists('hive'),
          checkCommandExists('beeline'),
        ]);

        let endpointReachable = false;
        let endpointErr = '';
        if (hiveEndpoint) {
          try {
            const controller = new AbortController();
            const timeout = setTimeout(() => controller.abort(), 3500);
            const resp = await fetch(hiveEndpoint, { signal: controller.signal });
            clearTimeout(timeout);
            endpointReachable = resp.ok;
            if (!resp.ok) endpointErr = `HTTP ${resp.status}`;
          } catch (e) {
            endpointErr = (e as Error).message;
          }
        }

        if (!hasHive && !hasBeeline && !endpointReachable) {
          res.status(503).json({
            success: false,
            simulated: false,
            error:
              `Apache Hive environment not detected (` +
              `hive CLI: ${hasHive ? 'found' : 'missing'}, ` +
              `beeline CLI: ${hasBeeline ? 'found' : 'missing'}, ` +
              `HiveServer2/WebHCat ${hiveEndpoint || 'unconfigured'}: ${endpointErr || 'unreachable'}). ` +
              `Switch to Demo Mode to execute HiveQL queries via the Python SQLite simulator.`,
          });
          return;
        }
      }

      const csvText = csv && csv.trim() ? csv : fs.readFileSync(DEMO_CSV_PATH, 'utf-8');
      const result = await runPythonAnalyzer({
        action: 'hive',
        csv: csvText,
        columnMapping,
        query: query || '',
      });
      res.json(result);
    } catch (err) {
      res.status(500).json({ success: false, error: (err as Error).message });
    }
  });

  app.post('/api/bigdata/check', async (req, res) => {
    const { webHdfsUrl, hiveEndpoint } = req.body as {
      webHdfsUrl?: string;
      hiveEndpoint?: string;
    };
    const [hasHdfs, hasPig, hasHive, hasBeeline] = await Promise.all([
      checkCommandExists('hdfs'),
      checkCommandExists('pig'),
      checkCommandExists('hive'),
      checkCommandExists('beeline'),
    ]);

    let webHdfsStatus = 'Not configured';
    if (webHdfsUrl) {
      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 3000);
        const resp = await fetch(`${webHdfsUrl.replace(/\/$/, '')}/webhdfs/v1/?op=LISTSTATUS`, {
          signal: controller.signal,
        });
        clearTimeout(timeout);
        webHdfsStatus = resp.ok ? `Connected (HTTP ${resp.status})` : `Error (HTTP ${resp.status})`;
      } catch (e) {
        webHdfsStatus = `Unreachable (${(e as Error).message})`;
      }
    }

    let hiveStatus = 'Not configured';
    if (hiveEndpoint) {
      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 3000);
        const resp = await fetch(hiveEndpoint, { signal: controller.signal });
        clearTimeout(timeout);
        hiveStatus = resp.ok ? `Connected (HTTP ${resp.status})` : `Error (HTTP ${resp.status})`;
      } catch (e) {
        hiveStatus = `Unreachable (${(e as Error).message})`;
      }
    }

    res.json({
      cli: { hdfs: hasHdfs, pig: hasPig, hive: hasHive, beeline: hasBeeline },
      endpoints: { webHdfsStatus, hiveStatus },
      clusterReady: (hasHdfs && hasPig && (hasHive || hasBeeline)) || webHdfsStatus.startsWith('Connected'),
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AgriInsight India Server listening on http://localhost:${PORT}`);
  });
}

startServer();
