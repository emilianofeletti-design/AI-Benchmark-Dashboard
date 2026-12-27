export type MetricKey =
  | 'mmluPro'
  | 'gpqaDiamond'
  | 'sweBench'
  | 'liveCodeBench'
  | 'math500'
  | 'humanEval'
  | 'arenaElo'
  | 'throughput'
  | 'costPer1M'
  | 'contextWindow';

export interface MetricDefinition {
  key: MetricKey;
  label: string;
  shortLabel: string;
  unit: string;
  category: 'reasoning' | 'coding' | 'efficiency';
  description: string;
  higherIsBetter: boolean;
  isRadarMetric: boolean;
  maxScale: number;
  decimals: number;
}

export interface AIModelBenchmark {
  id: string;
  openRouterId?: string;
  hfRepoId?: string;
  name: string;
  provider: string;
  license: 'Open-Weight' | 'Proprietario';
  releaseDate: string;
  parameters: string;
  contextWindow: number; // in tokens, e.g. 1048576
  costInputPer1M: number; // USD per 1M input tokens
  costOutputPer1M: number; // USD per 1M output tokens
  costPer1M: number; // Blended USD per 1M tokens (3:1 input:output ratio)
  throughput: number | null; // Output tokens/sec
  ttftMs: number | null; // Time to first token in ms
  // Core Academic & Arena Benchmarks (null when model is live-discovered from API catalog without verified benchmark scores yet)
  mmluPro: number | null; // % (0-100)
  gpqaDiamond: number | null; // % (0-100)
  sweBench: number | null; // % (0-100)
  liveCodeBench: number | null; // % (0-100)
  math500: number | null; // % (0-100)
  humanEval: number | null; // % (0-100)
  arenaElo: number | null; // Arena ELO score (e.g. 1350-1540)
  // Live API enrichment metadata
  hfDownloads?: number;
  hfLikes?: number;
  liveApiSynced?: boolean;
  hasVerifiedBenchmarks?: boolean;
  aaIntelligenceIndex?: number | null;
  autoSyncedAt?: string;
  isHistoricalMilestone?: boolean;
  historicalEraNote?: string;
  historicalLegacyBench?: {
    label: string;
    score: number;
    unit: string;
  };
  isCustomLocal?: boolean;
}

export interface LiveCatalogItem {
  id: string;
  name: string;
  provider: string;
  source: 'OpenRouter API' | 'HuggingFace Hub API';
  contextLength: number;
  promptCostPer1M: number;
  completionCostPer1M: number;
  downloads?: number;
  likes?: number;
  description?: string;
}

export interface CacheStats {
  source: 'local-cache' | 'live-api' | 'fallback-baseline';
  lastUpdated: number | null;
  expiresAt: number | null;
  ttlMinutes: number;
  sizeBytes: number;
  openRouterCount: number;
  huggingFaceCount: number;
  arenaLeaderboardCount: number;
  cacheHits: number;
  apiStatus: {
    openRouter: 'ok' | 'cached' | 'error' | 'idle';
    huggingFace: 'ok' | 'cached' | 'error' | 'idle';
    arenaLeaderboard: 'ok' | 'cached' | 'error' | 'idle';
  };
}

export type ScoringProfileKey = 'balanced' | 'coding' | 'science' | 'general';

export interface FilterPreferences {
  searchQuery: string;
  selectedProviders: string[];
  licenseFilter: 'all' | 'Open-Weight' | 'Proprietario';
  releaseYearFilter: 'all' | '2026' | '2025' | 'legacy';
  datasetScope: 'benchmarked' | 'all';
  minContextK: number;
  maxCostPer1M: number;
  visibleMetrics: MetricKey[];
  comparedModelIds: string[];
  activeChartTab: 'radar' | 'bar' | 'pareto';
  barChartMetric: MetricKey;
  paretoXMetric: MetricKey;
  paretoYMetric: MetricKey;
  cacheTtlMinutes: number;
  scoringProfile?: ScoringProfileKey;
}

