export type NavPage =
  | 'overview'
  | 'states'
  | 'crops'
  | 'seasonal'
  | 'stability'
  | 'diversification'
  | 'map'
  | 'bigdata'
  | 'dataset'
  | 'reports';

export type ExecutionMode = 'demo' | 'bigdata';

export interface CropRecord {
  State: string;
  District: string;
  Crop_Year: number;
  Season: string;
  Crop: string;
  Area: number;
  Production: number;
  Yield: number;
}

export interface StatePerformanceIndex {
  overall: number;
  productionScore: number;
  yieldScore: number;
  growthScore: number;
  diversityScore: number;
}

export interface StateSummary {
  state: string;
  districtCount: number;
  cropCount: number;
  totalArea: number;
  totalProduction: number;
  avgYield: number;
  records: number;
  productionGrowthPct: number | null;
  areaGrowthPct: number | null;
  hhi: number;
  shannonIndex: number;
  significantCrops: number;
  topCrop: string;
  topCropSharePct: number;
  performanceIndex?: StatePerformanceIndex;
}

export interface CropSummary {
  crop: string;
  stateCount: number;
  totalArea: number;
  totalProduction: number;
  avgYield: number;
  sharePercent: number;
  records: number;
  productionGrowthPct: number | null;
  areaGrowthPct: number | null;
  yieldGrowthPct: number | null;
}

export interface YearSummary {
  year: number;
  stateCount: number;
  cropCount: number;
  totalArea: number;
  totalProduction: number;
  avgYield: number;
  records: number;
  yoyGrowthPercent: number | null;
  areaYoyPercent: number | null;
  yieldYoyPercent: number | null;
}

export interface SeasonalSummary {
  season: string;
  stateCount: number;
  cropCount: number;
  totalArea: number;
  totalProduction: number;
  avgYield: number;
  sharePercent: number;
  topCrops: { crop: string; production: number }[];
}

export interface StabilitySeriesItem {
  name: string;
  yearsObserved: number;
  meanProduction: number;
  stdDev: number;
  cvPercent: number;
  minProduction: number;
  maxProduction: number;
  overallGrowthPct: number | null;
  maxConsecutiveDeclines: number;
  classification: 'Stable' | 'Moderately Variable' | 'Highly Variable' | 'Insufficient History';
  yearlySeries: { year: number; production: number }[];
  yoyRates: { year: number; yoyPct: number; production: number }[];
}

export interface InsightFeedItem {
  category: string;
  statement: string;
  metric: string;
  period: string;
  basis: string;
}

export interface EnrichmentJoinedRow {
  state: string;
  totalProduction: number;
  avgYield: number;
  contextYear: number | null;
  rainfallMm: number | null;
  irrigationPct: number | null;
  soilType: string;
  avgTempC: number | null;
}

export interface AnalyticsData {
  filters: {
    states: string[];
    crops: string[];
    years: number[];
    seasons: string[];
  };
  kpis: {
    totalProduction: number;
    totalArea: number;
    stateCount: number;
    districtCount: number;
    cropCount: number;
    avgYield: number;
    recordCount: number;
  };
  insights: {
    highestProducingState: string;
    highestProducingStateValue: number;
    mostProducedCrop: string;
    mostProducedCropValue: number;
    highestYieldingCrop: string;
    highestYieldingCropValue: number;
    latestYear: number | null;
  };
  insightFeed: InsightFeedItem[];
  stateSummary: StateSummary[];
  cropSummary: CropSummary[];
  yearSummary: YearSummary[];
  seasonalSummary: SeasonalSummary[];
  seasonalTrends: Record<string, number>[];
  cropStability: StabilitySeriesItem[];
  stateStability: StabilitySeriesItem[];
  cropHeatmap: {
    crops: string[];
    rows: Record<string, string | number>[];
  };
  enrichmentJoined: EnrichmentJoinedRow[];
  scatterPoints: CropRecord[];
  records: CropRecord[];
}

export interface DatasetStats {
  headers: string[];
  columnMapping?: Record<string, string>;
  hasYieldColumn: boolean;
  yieldComputedCount: number;
  rawRowCount: number;
  cleanedRowCount: number;
  invalidRowCount: number;
  duplicateCount: number;
  missingByColumn: Record<string, number>;
}

export interface PigStep {
  id: string;
  script: string;
  operation: string;
  inputRows: number;
  outputRows: number;
  details: string;
}

export interface PigRunResponse {
  valid: boolean;
  simulated?: boolean;
  engine?: string;
  executionTimeMs?: number;
  error?: string;
  steps?: PigStep[];
  metrics?: {
    rawRowCount: number;
    cleanedRowCount: number;
    invalidRowCount: number;
    duplicateCount: number;
    missingByColumn: Record<string, number>;
    yieldComputedCount: number;
  };
  outputs?: {
    cleanedPreview: CropRecord[];
    stateSummary: StateSummary[];
    cropSummary: CropSummary[];
    seasonalSummary: SeasonalSummary[];
  };
}

export interface HiveQueryResponse {
  success: boolean;
  simulated?: boolean;
  engine?: string;
  executionTimeMs?: number;
  rowCount?: number;
  columns?: string[];
  rows?: Record<string, unknown>[];
  error?: string;
}

export interface BigDataScripts {
  pig: { name: string; content: string }[];
  hive: { name: string; content: string }[];
  commands: { name: string; content: string }[];
}

export interface BigDataConfig {
  webHdfsUrl: string;
  hdfsInputPath: string;
  hiveEndpoint: string;
  hadoopUser: string;
}
