import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  Search,
  SlidersHorizontal,
  RefreshCw,
  Download,
  Sun,
  Moon,
  Plus,
  Database,
  RotateCcw,
  Trash2,
  CheckCircle2,
  X,
  PlayCircle,
  Share2,
} from 'lucide-react';
import {
  AIModelBenchmark,
  CacheStats,
  FilterPreferences,
  LiveCatalogItem,
  MetricKey,
  ScoringProfileKey,
} from './types/benchmark';
import {
  BASELINE_MODELS,
  HISTORICAL_MILESTONE_MODELS,
  DEFAULT_PREFERENCES,
  METRIC_DEFINITIONS,
  clearLocalApiCache,
  fetchBenchmarksWithCache,
  generateBenchmarkCsv,
  generateIncrementalLedgerJson,
  getIncrementalLedgerStats,
  loadCustomModels,
  loadUserPreferences,
  saveCustomModels,
  saveUserPreferences,
} from './services/benchmarkApi';
import { BenchmarkCharts } from './components/BenchmarkCharts';
import { BenchmarkTable } from './components/BenchmarkTable';
import { LocalModelModal } from './components/LocalModelModal';
import { ModelDetailDrawer } from './components/ModelDetailDrawer';
import { HistoricalTimelinePage } from './components/HistoricalTimelinePage';
import { HeadToHeadComparison } from './components/HeadToHeadComparison';

export default function App() {
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('aibench_atlas_theme');
      return saved ? saved === 'dark' : true;
    } catch {
      return true;
    }
  });

  const [preferences, setPreferences] = useState<FilterPreferences>(() =>
    loadUserPreferences()
  );
  const [apiModels, setApiModels] = useState<AIModelBenchmark[]>(() => [
    ...BASELINE_MODELS,
    ...HISTORICAL_MILESTONE_MODELS,
  ]);
  const [customModels, setCustomModels] = useState<AIModelBenchmark[]>(() =>
    loadCustomModels()
  );
  const [liveCatalog, setLiveCatalog] = useState<LiveCatalogItem[]>([]);
  const [isLoadingApi, setIsLoadingApi] = useState<boolean>(false);
  const [activePage, setActivePage] = useState<'dashboard' | 'timeline'>('dashboard');
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [selectedModel, setSelectedModel] = useState<AIModelBenchmark | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const [cacheStats, setCacheStats] = useState<CacheStats>({
    source: 'local-cache',
    lastUpdated: Date.now(),
    expiresAt: Date.now() + 60 * 60 * 1000,
    ttlMinutes: preferences.cacheTtlMinutes,
    sizeBytes: 0,
    openRouterCount: 0,
    huggingFaceCount: 0,
    arenaLeaderboardCount: 0,
    cacheHits: 0,
    apiStatus: {
      openRouter: 'idle',
      huggingFace: 'idle',
      arenaLeaderboard: 'idle',
    },
  });

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 3200);
  }, []);

  const navigateToDashboardSection = useCallback((sectionId: string) => {
    setActivePage('dashboard');
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        document
          .getElementById(sectionId)
          ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });
  }, []);

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('aibench_atlas_theme', isDark ? 'dark' : 'light');
    } catch {
      // Ignore storage error
    }
  }, [isDark]);

  // Persist user filter & metric customization preferences locally
  const updatePreferences = useCallback((partial: Partial<FilterPreferences>) => {
    setPreferences((prev) => {
      const updated = { ...prev, ...partial };
      saveUserPreferences(updated);
      return updated;
    });
  }, []);

  // Read shareable deep-link hash parameters (#page=timeline&compare=a,b&profile=coding...) on initial mount
  useEffect(() => {
    if (typeof window === 'undefined' || !window.location.hash) return;
    const rawHash = window.location.hash.replace(/^#/, '');
    if (!rawHash.includes('=')) return;
    const params = new URLSearchParams(rawHash);
    const partial: Partial<FilterPreferences> = {};

    const pageParam = params.get('page');
    if (pageParam === 'timeline') {
      setActivePage('timeline');
    }

    const compareParam = params.get('compare');
    if (compareParam) {
      const ids = compareParam
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      if (ids.length > 0) partial.comparedModelIds = ids.slice(0, 6);
    }

    const licParam = params.get('lic');
    if (
      licParam === 'all' ||
      licParam === 'Open-Weight' ||
      licParam === 'Proprietario'
    ) {
      partial.licenseFilter = licParam;
    }

    const yrParam = params.get('yr');
    if (
      yrParam === 'all' ||
      yrParam === '2026' ||
      yrParam === '2025' ||
      yrParam === 'legacy'
    ) {
      partial.releaseYearFilter = yrParam;
    }

    const profParam = params.get('profile') as ScoringProfileKey | null;
    if (
      profParam === 'balanced' ||
      profParam === 'coding' ||
      profParam === 'science' ||
      profParam === 'general'
    ) {
      partial.scoringProfile = profParam;
    }

    const qParam = params.get('q');
    if (qParam !== null) {
      partial.searchQuery = qParam;
    }

    if (Object.keys(partial).length > 0) {
      updatePreferences(partial);
    }
  }, [updatePreferences]);

  const handleShareUrl = useCallback(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams();
    if (activePage === 'timeline') params.set('page', 'timeline');
    if (preferences.comparedModelIds.length > 0) {
      params.set('compare', preferences.comparedModelIds.slice(0, 6).join(','));
    }
    if (preferences.licenseFilter !== 'all') {
      params.set('lic', preferences.licenseFilter);
    }
    if (preferences.releaseYearFilter !== 'all') {
      params.set('yr', preferences.releaseYearFilter);
    }
    if (preferences.scoringProfile && preferences.scoringProfile !== 'balanced') {
      params.set('profile', preferences.scoringProfile);
    }
    if (preferences.searchQuery.trim() !== '') {
      params.set('q', preferences.searchQuery.trim());
    }

    const hashStr = params.toString();
    const baseUrl = window.location.href.split('#')[0];
    const fullShareUrl = hashStr ? `${baseUrl}#${hashStr}` : baseUrl;
    window.history.replaceState(null, '', hashStr ? `#${hashStr}` : window.location.pathname);
    navigator.clipboard?.writeText(fullShareUrl);
    showToast('Link diretto della vista copiato negli appunti.');
  }, [activePage, preferences, showToast]);

  // Load benchmark metrics via local cache or live free public APIs
  const syncBenchmarkData = useCallback(
    async (forceRefresh: boolean = false) => {
      setIsLoadingApi(true);
      try {
        const result = await fetchBenchmarksWithCache(
          preferences.cacheTtlMinutes,
          forceRefresh
        );
        setApiModels(result.models);
        setLiveCatalog(result.liveCatalog);
        setCacheStats(result.cacheStats);
        if (forceRefresh) {
          showToast(
            result.cacheStats.source === 'live-api'
              ? 'Dati sincronizzati dalle API live e salvati in cache locale.'
              : 'Baseline locale 2026 ricaricata (modalità offline).'
          );
        }
      } finally {
        setIsLoadingApi(false);
      }
    },
    [preferences.cacheTtlMinutes, showToast]
  );

  useEffect(() => {
    syncBenchmarkData(false);
  }, [syncBenchmarkData]);

  // Combine verified + API-synced models with user's custom local models
  const allModels = useMemo(
    () => [...customModels, ...apiModels],
    [customModels, apiModels]
  );

  // Count total verified-benchmark models vs full live API dataset
  const benchmarkedCount = useMemo(
    () =>
      allModels.filter(
        (m) => m.hasVerifiedBenchmarks !== false || m.isCustomLocal
      ).length,
    [allModels]
  );

  // Extract unique providers for filtering (scoped to current dataset mode or search)
  const allProviders = useMemo(() => {
    const sourcePool =
      preferences.datasetScope === 'all' ||
      preferences.searchQuery.trim().length >= 2
        ? allModels
        : allModels.filter(
            (m) => m.hasVerifiedBenchmarks !== false || m.isCustomLocal
          );
    const set = new Set<string>(sourcePool.map((m) => m.provider));
    return Array.from(set).sort();
  }, [allModels, preferences.datasetScope, preferences.searchQuery]);

  // Count active non-default filters for clear feedback
  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (preferences.searchQuery.trim() !== '') count++;
    if (preferences.selectedProviders.length > 0) count++;
    if (preferences.licenseFilter !== 'all') count++;
    if (preferences.releaseYearFilter !== 'all') count++;
    if (preferences.datasetScope !== 'benchmarked') count++;
    if (preferences.minContextK > 0) count++;
    if (preferences.maxCostPer1M < 75) count++;
    return count;
  }, [preferences]);

  // Filter models according to user preferences (searching >= 2 chars automatically searches full live API catalog)
  const filteredModels = useMemo(() => {
    const trimmedSearch = preferences.searchQuery.trim().toLowerCase();
    const allowFullCatalogSearch = trimmedSearch.length >= 2;

    return allModels.filter((model) => {
      if (
        preferences.datasetScope === 'benchmarked' &&
        !allowFullCatalogSearch &&
        model.hasVerifiedBenchmarks === false &&
        !model.isCustomLocal
      ) {
        return false;
      }

      if (trimmedSearch !== '') {
        const matchName = model.name.toLowerCase().includes(trimmedSearch);
        const matchProv = model.provider.toLowerCase().includes(trimmedSearch);
        const matchParam = model.parameters.toLowerCase().includes(trimmedSearch);
        const matchId = (model.openRouterId ?? '')
          .toLowerCase()
          .includes(trimmedSearch);
        if (!matchName && !matchProv && !matchParam && !matchId) return false;
      }

      if (
        preferences.selectedProviders.length > 0 &&
        !preferences.selectedProviders.includes(model.provider)
      ) {
        return false;
      }

      if (
        preferences.licenseFilter !== 'all' &&
        model.license !== preferences.licenseFilter
      ) {
        return false;
      }

      if (preferences.releaseYearFilter !== 'all') {
        if (preferences.releaseYearFilter === 'legacy') {
          const yrNum = parseInt(model.releaseDate.slice(0, 4), 10);
          if (Number.isNaN(yrNum) || yrNum > 2024) return false;
        } else if (!model.releaseDate.startsWith(preferences.releaseYearFilter)) {
          return false;
        }
      }

      // Normalize decimal vs binary context window reporting (e.g. Anthropic's 1,000,000 tokens = 1024k "1.0M tok" slider step)
      const rawContextK = Math.round(model.contextWindow / 1000);
      const effectiveContextK =
        rawContextK >= 1000 && rawContextK < 1024
          ? 1024
          : rawContextK >= 500 && rawContextK < 512
          ? 512
          : rawContextK >= 250 && rawContextK < 256
          ? 256
          : rawContextK >= 125 && rawContextK < 128
          ? 128
          : rawContextK;
      if (effectiveContextK < preferences.minContextK) {
        return false;
      }

      if (
        preferences.maxCostPer1M < 75 &&
        model.costPer1M > preferences.maxCostPer1M
      ) {
        return false;
      }

      return true;
    });
  }, [allModels, preferences]);

  // Toggle a model in the Radar/Bar comparison list
  const handleToggleCompareModel = useCallback((modelId: string) => {
    setPreferences((prev) => {
      const exists = prev.comparedModelIds.includes(modelId);
      let nextIds: string[];
      if (exists) {
        nextIds = prev.comparedModelIds.filter((id) => id !== modelId);
      } else {
        nextIds = [...prev.comparedModelIds.slice(-5), modelId];
      }
      const updated = { ...prev, comparedModelIds: nextIds };
      saveUserPreferences(updated);
      return updated;
    });
  }, []);

  // Toggle visibility of a benchmark metric
  const handleToggleMetric = (key: MetricKey) => {
    const exists = preferences.visibleMetrics.includes(key);
    if (exists && preferences.visibleMetrics.length <= 2) {
      return;
    }
    const nextMetrics = exists
      ? preferences.visibleMetrics.filter((k) => k !== key)
      : [...preferences.visibleMetrics, key];
    updatePreferences({ visibleMetrics: nextMetrics });
  };

  // Toggle provider filter
  const handleToggleProvider = (provider: string) => {
    const exists = preferences.selectedProviders.includes(provider);
    const nextProviders = exists
      ? preferences.selectedProviders.filter((p) => p !== provider)
      : [...preferences.selectedProviders, provider];
    updatePreferences({ selectedProviders: nextProviders });
  };

  // Add custom local model
  const handleAddCustomModel = (model: AIModelBenchmark) => {
    const updated = [model, ...customModels];
    setCustomModels(updated);
    saveCustomModels(updated);
    updatePreferences({
      comparedModelIds: [model.id, ...preferences.comparedModelIds.slice(0, 5)],
    });
    showToast(`"${model.name}" salvato nella memoria locale del browser.`);
  };

  // Delete custom local model
  const handleDeleteCustomModel = (modelId: string) => {
    const updated = customModels.filter((m) => m.id !== modelId);
    setCustomModels(updated);
    saveCustomModels(updated);
    showToast('Modello locale rimosso.');
  };

  // Export filtered models & visible metrics as CSV locally
  const handleExportCsv = useCallback(() => {
    const csvContent = generateBenchmarkCsv(
      filteredModels,
      preferences.visibleMetrics
    );
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const dateStamp = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.setAttribute('download', `ai-benchmarks-export-${dateStamp}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast(`Esportato file CSV locale con ${filteredModels.length} modelli.`);
  }, [filteredModels, preferences.visibleMetrics, showToast]);

  // Export full incremental historical JSON ledger (compatible with public/data/historical-ledger.json)
  const handleExportIncrementalJson = useCallback(() => {
    const jsonContent = generateIncrementalLedgerJson(allModels);
    const blob = new Blob([jsonContent], { type: 'application/json;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'historical-ledger.json');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    const stats = getIncrementalLedgerStats();
    showToast(
      `Scaricato historical-ledger.json incrementale (${allModels.length} modelli, Rev #${stats.revisionCount}).`
    );
  }, [allModels, showToast]);

  // Clear local API cache and re-fetch (preserving the append-only incremental ledger)
  const handleClearCache = () => {
    clearLocalApiCache();
    syncBenchmarkData(true);
  };

  // Summary KPIs calculated dynamically from filtered models (skipping nulls cleanly)
  const kpiSummary = useMemo(() => {
    if (filteredModels.length === 0) {
      return {
        topArena: null as AIModelBenchmark | null,
        topCoding: null as AIModelBenchmark | null,
        bestValue: null as AIModelBenchmark | null,
        avgThroughput: 0,
      };
    }

    const withArena = filteredModels.filter((m) => m.arenaElo !== null);
    const withSwe = filteredModels.filter((m) => m.sweBench !== null);
    const withMmlu = filteredModels.filter((m) => m.mmluPro !== null);
    const withSpeed = filteredModels.filter((m) => m.throughput !== null);

    const byArena = [...withArena].sort(
      (a, b) => (b.arenaElo ?? 0) - (a.arenaElo ?? 0)
    );
    const bySwe = [...withSwe].sort(
      (a, b) => (b.sweBench ?? 0) - (a.sweBench ?? 0)
    );
    const byValue = [...withMmlu].sort(
      (a, b) =>
        (b.mmluPro ?? 0) / Math.max(0.08, b.costPer1M) -
        (a.mmluPro ?? 0) / Math.max(0.08, a.costPer1M)
    );
    const avgSpeed =
      withSpeed.length > 0
        ? Math.round(
            withSpeed.reduce((acc, m) => acc + (m.throughput ?? 0), 0) /
              withSpeed.length
          )
        : 0;

    return {
      topArena: byArena[0] ?? null,
      topCoding: bySwe[0] ?? null,
      bestValue: byValue[0] ?? filteredModels[0] ?? null,
      avgThroughput: avgSpeed,
    };
  }, [filteredModels]);

  const formatContextFilter = (ctxK: number) => {
    if (ctxK === 0) return 'Qualsiasi';
    if (ctxK >= 1000) return `${(ctxK / 1000).toFixed(1)}M tok`;
    return `${ctxK}k tok`;
  };

  return (
    <div className="min-h-screen flex flex-col studio-bg bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Top Bar Contract: strictly 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xs border-b border-slate-200 dark:border-slate-800 py-2.5">
        <div className="w-[95%] mx-auto flex items-center justify-between gap-8">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => {
              setActivePage('dashboard');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
          >
            AIBenchmark Atlas
          </button>

          {/* Zone 2: 5 concise single-line text navigation links */}
          <nav
            aria-label="Navigazione principale"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300"
          >
            <button
              type="button"
              onClick={() => navigateToDashboardSection('grafici')}
              className={`hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activePage === 'dashboard'
                  ? 'text-slate-900 dark:text-white'
                  : ''
              }`}
            >
              Grafici
            </button>
            <button
              type="button"
              onClick={() => {
                setActivePage('timeline');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={`hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activePage === 'timeline'
                  ? 'text-blue-600 dark:text-blue-400 underline underline-offset-4'
                  : ''
              }`}
            >
              Timeline Video
            </button>
            <button
              type="button"
              onClick={() => navigateToDashboardSection('tabella')}
              className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Tabella
            </button>
            <button
              type="button"
              onClick={() => navigateToDashboardSection('personalizza')}
              className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Filtri
            </button>
            <button
              type="button"
              onClick={() => navigateToDashboardSection('cache-api')}
              className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Cache & API
            </button>
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleExportCsv}
              className="px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              Esporta CSV
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Container: 95% screen width */}
      <main
        id="top"
        className="flex-1 w-[95%] mx-auto py-4 space-y-4"
      >
        {activePage === 'timeline' ? (
          <HistoricalTimelinePage
            allModels={allModels}
            filteredModels={filteredModels}
            activeFilterCount={activeFilterCount}
            isDark={isDark}
            onToggleDark={() => setIsDark((d) => !d)}
            onSelectModelDetail={setSelectedModel}
            onBackToDashboard={() => {
              setActivePage('dashboard');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        ) : (
          <>
        {/* Compact Desktop Hero & Workspace Controls */}
        <section className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                Confronto Prestazioni e Benchmark Modelli AI (2026)
              </h1>
              <span className="text-xs font-medium text-blue-600 dark:text-blue-400 whitespace-nowrap">
                Dicembre 2026 · Zero Login · 100% Locale
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-0.5 truncate">
              Claude Opus 5.6, Fable 5.2 &amp; Sonnet 5.6, GPT-6.3 Astra, Gemini 4 Neon &amp; Helium, Kimi K3.2, GLM 5.4, Qwen4 Max, DeepSeek V4.1 — sync live da OpenRouter ({allModels.length} modelli), Artificial Analysis, ALL-Bench e Hugging Face.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                setActivePage('timeline');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800/80 hover:bg-blue-100 dark:hover:bg-blue-950/70 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <PlayCircle className="w-3.5 h-3.5" />
              <span>Timeline Video</span>
            </button>

            <button
              type="button"
              onClick={handleShareUrl}
              title="Genera e copia link condivisibile con filtri e modelli selezionati"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
              <span>Condividi Vista</span>
            </button>

            <button
              type="button"
              onClick={() => setIsModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
              <span>Aggiungi / Importa</span>
            </button>

            <button
              type="button"
              onClick={() => syncBenchmarkData(true)}
              disabled={isLoadingApi}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isLoadingApi ? 'animate-spin text-blue-600' : ''}`}
              />
              <span>{isLoadingApi ? 'Sincronizzazione...' : 'Aggiorna API'}</span>
            </button>

            <button
              type="button"
              onClick={() => setIsDark(!isDark)}
              aria-label={isDark ? 'Passa a tema chiaro' : 'Passa a tema scuro'}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isDark ? (
                <>
                  <Sun className="w-3.5 h-3.5 text-amber-400" />
                  <span>Tema Chiaro</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5 text-slate-700" />
                  <span>Tema Scuro</span>
                </>
              )}
            </button>
          </div>
        </section>

        {/* 4-Column Quantitative Summary Strip (Institutional Telemetry Density) */}
        <section
          aria-label="Indicatori sintetici"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5"
        >
          <button
            type="button"
            disabled={!kpiSummary.topArena}
            onClick={() => kpiSummary.topArena && setSelectedModel(kpiSummary.topArena)}
            className="studio-panel text-left bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 border-t-2 border-t-blue-600 dark:border-t-blue-500 hover:border-blue-400 dark:hover:border-blue-700 rounded-xl px-4 py-3 transition-colors cursor-pointer disabled:cursor-default"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 dark:text-slate-500">
                01 · PREFERENZA UMANA
              </span>
              <span className="text-[11px] font-mono text-slate-400 dark:text-slate-500">
                {kpiSummary.topArena?.provider ?? ''}
              </span>
            </div>
            <div className="flex items-baseline justify-between gap-2 mt-1">
              <p className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 truncate">
                {kpiSummary.topArena?.name ?? 'N/D'}
              </p>
              <span className="text-xs font-mono tabular-nums font-semibold text-blue-600 dark:text-blue-400 shrink-0">
                {kpiSummary.topArena ? `${kpiSummary.topArena.arenaElo} ELO` : '—'}
              </span>
            </div>
          </button>

          <button
            type="button"
            disabled={!kpiSummary.topCoding}
            onClick={() => kpiSummary.topCoding && setSelectedModel(kpiSummary.topCoding)}
            className="studio-panel text-left bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 border-t-2 border-t-emerald-600 dark:border-t-emerald-500 hover:border-emerald-400 dark:hover:border-emerald-700 rounded-xl px-4 py-3 transition-colors cursor-pointer disabled:cursor-default"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 dark:text-slate-500">
                02 · INGEGNERIA SWE-BENCH
              </span>
              <span className="text-[11px] font-mono text-slate-400 dark:text-slate-500">
                {kpiSummary.topCoding?.provider ?? ''}
              </span>
            </div>
            <div className="flex items-baseline justify-between gap-2 mt-1">
              <p className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 truncate">
                {kpiSummary.topCoding?.name ?? 'N/D'}
              </p>
              <span className="text-xs font-mono tabular-nums font-semibold text-emerald-600 dark:text-emerald-400 shrink-0">
                {kpiSummary.topCoding?.sweBench !== null &&
                kpiSummary.topCoding?.sweBench !== undefined
                  ? `${kpiSummary.topCoding.sweBench.toFixed(1)}%`
                  : '—'}
              </span>
            </div>
          </button>

          <button
            type="button"
            disabled={!kpiSummary.bestValue}
            onClick={() => kpiSummary.bestValue && setSelectedModel(kpiSummary.bestValue)}
            className="studio-panel text-left bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 border-t-2 border-t-amber-500 dark:border-t-amber-400 hover:border-amber-400 dark:hover:border-amber-700 rounded-xl px-4 py-3 transition-colors cursor-pointer disabled:cursor-default"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 dark:text-slate-500">
                03 · EFFICIENZA QUALITÀ/COSTO
              </span>
              <span className="text-[11px] font-mono text-slate-400 dark:text-slate-500">
                {kpiSummary.bestValue?.provider ?? ''}
              </span>
            </div>
            <div className="flex items-baseline justify-between gap-2 mt-1">
              <p className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 truncate">
                {kpiSummary.bestValue?.name ?? 'N/D'}
              </p>
              <span className="text-xs font-mono tabular-nums font-semibold text-amber-600 dark:text-amber-400 shrink-0">
                {kpiSummary.bestValue ? `$${kpiSummary.bestValue.costPer1M.toFixed(2)}/1M` : '—'}
              </span>
            </div>
          </button>

          <a
            href="#cache-api"
            className="studio-panel text-left bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 border-t-2 border-t-slate-400 dark:border-t-slate-600 hover:border-slate-300 dark:hover:border-slate-700 rounded-xl px-4 py-3 transition-colors block"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 dark:text-slate-500">
                04 · VELOCITÀ & SORGENTE
              </span>
              <span className="text-[11px] font-mono text-slate-400 dark:text-slate-500">
                {allModels.length} mod
              </span>
            </div>
            <div className="flex items-baseline justify-between gap-2 mt-1">
              <p className="text-sm sm:text-base font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                {kpiSummary.avgThroughput} tok/s
              </p>
              <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
                {cacheStats.source === 'local-cache'
                  ? `Cache (${cacheStats.cacheHits} hit)`
                  : 'API Live'}
              </span>
            </div>
          </a>
        </section>

        {/* Main Workspace Split: compact 310px filter sidebar + full remaining width for Chart.js */}
        <div className="flex flex-col lg:flex-row gap-4 xl:gap-5 items-stretch">
          {/* Left Column: Compact Filters & Metric Customization */}
          <aside
            id="personalizza"
            className="studio-panel w-full lg:w-[300px] xl:w-[320px] shrink-0 bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-xl p-4 flex flex-col justify-between gap-3.5"
          >
            <div className="space-y-3.5">
              <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <SlidersHorizontal className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Filtri & Metriche
                    {activeFilterCount > 0 && (
                      <span className="ml-1.5 font-mono text-xs font-normal text-blue-600 dark:text-blue-400">
                        ({activeFilterCount} attivi)
                      </span>
                    )}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    updatePreferences(DEFAULT_PREFERENCES);
                    showToast('Filtri e metriche ripristinati ai valori predefiniti.');
                  }}
                  className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset</span>
                </button>
              </div>

              {/* Search Input */}
              <div>
                <label
                  htmlFor="model-search"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Cerca Modello o Architettura
                </label>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="model-search"
                    type="text"
                    value={preferences.searchQuery}
                    onChange={(e) =>
                      updatePreferences({ searchQuery: e.target.value })
                    }
                    placeholder="es. GPT-6.2 Astra, Sol, Fable 5.2, GLM 5.4..."
                    className="w-full pl-8 pr-8 py-2 text-xs rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  {preferences.searchQuery && (
                    <button
                      type="button"
                      onClick={() => updatePreferences({ searchQuery: '' })}
                      aria-label="Cancella ricerca"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Dataset Scope Switcher (Benchmarked vs Full Live OpenRouter Catalog) */}
              <div>
                <span className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Ambito Catalogo Modelli
                </span>
                <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
                  <button
                    type="button"
                    onClick={() => {
                      const benchProviders = new Set(
                        allModels
                          .filter(
                            (m) =>
                              m.hasVerifiedBenchmarks !== false || m.isCustomLocal
                          )
                          .map((m) => m.provider)
                      );
                      updatePreferences({
                        datasetScope: 'benchmarked',
                        selectedProviders: preferences.selectedProviders.filter(
                          (p) => benchProviders.has(p)
                        ),
                      });
                    }}
                    className={`py-1.5 px-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      preferences.datasetScope === 'benchmarked'
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    Con Benchmark ({benchmarkedCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => updatePreferences({ datasetScope: 'all' })}
                    className={`py-1.5 px-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      preferences.datasetScope === 'all'
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    Tutti Live API ({allModels.length})
                  </button>
                </div>
              </div>

              {/* License & Generation Segmented Controls */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
                <div>
                  <span className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Tipologia Licenza
                  </span>
                  <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
                    {(['all', 'Open-Weight', 'Proprietario'] as const).map((lic) => (
                      <button
                        key={lic}
                        type="button"
                        onClick={() => updatePreferences({ licenseFilter: lic })}
                        className={`py-1.5 px-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          preferences.licenseFilter === lic
                            ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                        }`}
                      >
                        {lic === 'all' ? 'Tutti' : lic}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Generazione / Anno Rilascio
                  </span>
                  <div className="grid grid-cols-4 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
                    {(['all', '2026', '2025', 'legacy'] as const).map((yr) => (
                      <button
                        key={yr}
                        type="button"
                        onClick={() => updatePreferences({ releaseYearFilter: yr })}
                        className={`py-1.5 px-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          preferences.releaseYearFilter === yr
                            ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                        }`}
                      >
                        {yr === 'all' ? 'Tutti' : yr === 'legacy' ? '≤ 2024' : yr}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Cost & Context Sliders (full 0..$75 & 0..2M range for 2026 models) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3.5 pt-3 border-t border-slate-200 dark:border-slate-800">
                <div>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <label
                      htmlFor="max-cost-range"
                      className="font-medium text-slate-700 dark:text-slate-300"
                    >
                      Costo Max ($ / 1M Token)
                    </label>
                    <span className="font-mono tabular-nums font-semibold text-blue-600 dark:text-blue-400">
                      {preferences.maxCostPer1M >= 75
                        ? 'Qualsiasi'
                        : `≤ $${preferences.maxCostPer1M.toFixed(2)}`}
                    </span>
                  </div>
                  <input
                    id="max-cost-range"
                    type="range"
                    min="0.5"
                    max="75"
                    step="0.5"
                    value={preferences.maxCostPer1M}
                    onChange={(e) =>
                      updatePreferences({ maxCostPer1M: Number(e.target.value) })
                    }
                    className="w-full accent-blue-600 cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <label
                      htmlFor="min-ctx-range"
                      className="font-medium text-slate-700 dark:text-slate-300"
                    >
                      Contesto Minimo
                    </label>
                    <span className="font-mono tabular-nums font-semibold text-blue-600 dark:text-blue-400">
                      {formatContextFilter(preferences.minContextK)}
                    </span>
                  </div>
                  <input
                    id="min-ctx-range"
                    type="range"
                    min="0"
                    max="2000"
                    step="128"
                    value={preferences.minContextK}
                    onChange={(e) =>
                      updatePreferences({ minContextK: Number(e.target.value) })
                    }
                    className="w-full accent-blue-600 cursor-pointer"
                  />
                </div>
              </div>

              {/* Metric Visibility Checkboxes */}
              <div className="pt-3 border-t border-slate-200 dark:border-slate-800">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    Metriche Visibili ({preferences.visibleMetrics.length}/{METRIC_DEFINITIONS.length})
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      updatePreferences({
                        visibleMetrics: METRIC_DEFINITIONS.map((d) => d.key),
                      })
                    }
                    className="text-xs text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                  >
                    Tutte
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {METRIC_DEFINITIONS.map((def) => {
                    const checked = preferences.visibleMetrics.includes(def.key);
                    return (
                      <label
                        key={def.key}
                        className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-xs cursor-pointer transition-colors ${
                          checked
                            ? 'bg-blue-50/50 dark:bg-blue-950/30 border-blue-200 dark:border-blue-800/80 text-slate-900 dark:text-slate-100 font-medium'
                            : 'bg-slate-50/60 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => handleToggleMetric(def.key)}
                          className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                        />
                        <span className="truncate">{def.shortLabel}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Provider Filter Buttons */}
              <div className="pt-3 border-t border-slate-200 dark:border-slate-800">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    Provider AI
                  </span>
                  {preferences.selectedProviders.length > 0 && (
                    <button
                      type="button"
                      onClick={() => updatePreferences({ selectedProviders: [] })}
                      className="text-xs text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                    >
                      Tutti ({allProviders.length})
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto pr-1">
                  {allProviders.map((prov) => {
                    const active = preferences.selectedProviders.includes(prov);
                    return (
                      <button
                        key={prov}
                        type="button"
                        onClick={() => handleToggleProvider(prov)}
                        className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 border-slate-900 dark:border-slate-100'
                            : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-400'
                        }`}
                      >
                        {prov}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </aside>

          {/* Right Column: Full-stretch Interactive Chart.js Viewport */}
          <div className="flex-1 flex flex-col min-w-0">
            <BenchmarkCharts
              models={filteredModels}
              preferences={preferences}
              onUpdatePreferences={updatePreferences}
              onToggleCompareModel={handleToggleCompareModel}
              onSelectModelDetail={setSelectedModel}
              isDark={isDark}
            />
          </div>
        </div>

        {/* Side-by-Side Head-to-Head Delta Matrix & Token Cost Simulator */}
        <HeadToHeadComparison
          models={filteredModels}
          comparedModelIds={preferences.comparedModelIds}
          onUpdateComparedIds={(nextIds) =>
            updatePreferences({ comparedModelIds: nextIds })
          }
          onSelectModelDetail={setSelectedModel}
        />

        {/* Dynamic Benchmark Table Section */}
        <BenchmarkTable
          models={filteredModels}
          visibleMetrics={preferences.visibleMetrics}
          comparedModelIds={preferences.comparedModelIds}
          scoringProfile={preferences.scoringProfile ?? 'balanced'}
          onChangeScoringProfile={(profile) =>
            updatePreferences({ scoringProfile: profile })
          }
          onToggleCompareModel={handleToggleCompareModel}
          onSelectModelDetail={setSelectedModel}
          onDeleteCustomModel={handleDeleteCustomModel}
          onExportCsv={handleExportCsv}
        />

        {/* Local Cache & External Open-Source API Inspector Panel */}
        <section
          id="cache-api"
          className="studio-panel bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-xl p-5 sm:p-6"
        >
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
            <div className="flex items-start gap-3">
              <Database className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  Gestione Cache Locale & Sorgenti API Open-Source
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  I dati vengono recuperati direttamente dal browser tramite OpenRouter API, ALL-Bench Leaderboard, AI Model Index e Hugging Face Hub e salvati in localStorage senza trasmettere mai dati personali.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 self-start md:self-auto">
              <div className="flex items-center gap-1.5">
                <label
                  htmlFor="cache-ttl-select"
                  className="text-xs font-medium text-slate-600 dark:text-slate-400"
                >
                  TTL Cache:
                </label>
                <select
                  id="cache-ttl-select"
                  value={preferences.cacheTtlMinutes}
                  onChange={(e) => {
                    updatePreferences({
                      cacheTtlMinutes: Number(e.target.value),
                    });
                    showToast(`Durata cache locale impostata a ${e.target.value} minuti.`);
                  }}
                  className="px-2.5 py-1.5 text-xs font-medium rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                >
                  <option value={15}>15 Minuti</option>
                  <option value={60}>1 Ora</option>
                  <option value={360}>6 Ore</option>
                  <option value={1440}>24 Ore</option>
                </select>
              </div>

              <button
                type="button"
                onClick={handleExportIncrementalJson}
                title="Scarica lo storico JSON incrementale completo (compatibile con public/data/historical-ledger.json)"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800/70 hover:bg-blue-100 dark:hover:bg-blue-900/60 rounded-lg transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Scarica JSON Incrementale</span>
              </button>

              <button
                type="button"
                onClick={handleClearCache}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Svuota Cache & Ricarica</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-4 text-xs">
            <div>
              <span className="text-slate-500 dark:text-slate-400 block">
                Sorgente Dati Attiva
              </span>
              <span className="font-semibold text-slate-900 dark:text-slate-100 mt-0.5 block">
                {cacheStats.source === 'local-cache'
                  ? 'Cache Locale Browser (Zero Latenza)'
                  : cacheStats.source === 'live-api'
                  ? 'Fetch API Live Diretto'
                  : 'Baseline Locale 2026 (Offline)'}
              </span>
            </div>

            <div>
              <span className="text-slate-500 dark:text-slate-400 block">
                Feed API Open-Source Attivi
              </span>
              <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100 mt-0.5 block">
                {cacheStats.openRouterCount} OR · {cacheStats.huggingFaceCount} HF · {cacheStats.arenaLeaderboardCount} Leaderboard
              </span>
            </div>

            <div>
              <span className="text-slate-500 dark:text-slate-400 block">
                Memoria Cache & Risparmio Chiamate
              </span>
              <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100 mt-0.5 block">
                {(cacheStats.sizeBytes / 1024).toFixed(1)} KB · {cacheStats.cacheHits} chiamate risparmiate
              </span>
            </div>

            <div>
              <span className="text-slate-500 dark:text-slate-400 block">
                Ultimo Aggiornamento / Scadenza TTL
              </span>
              <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100 mt-0.5 block">
                {cacheStats.lastUpdated
                  ? new Date(cacheStats.lastUpdated).toLocaleTimeString('it-IT', {
                      hour: '2-digit',
                      minute: '2-digit',
                      second: '2-digit',
                    })
                  : 'N/D'}{' '}
                (TTL {preferences.cacheTtlMinutes}m)
              </span>
            </div>
          </div>
        </section>
          </>
        )}
      </main>

      {/* Clean Minimal Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 py-4 mt-6">
        <div className="w-[95%] mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <div>
            AIBenchmark Atlas · Deploy statico pronto per GitHub Pages · Nessun login, nessun tracciamento esterno.
          </div>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setIsModalOpen(true)}
              className="hover:text-slate-900 dark:hover:text-slate-100 underline underline-offset-4 cursor-pointer"
            >
              Aggiungi Modello Locale
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="hover:text-slate-900 dark:hover:text-slate-100 underline underline-offset-4 cursor-pointer flex items-center gap-1"
            >
              <Download className="w-3 h-3" />
              <span>Scarica CSV</span>
            </button>
          </div>
        </div>
      </footer>

      {/* Model Detail Inspector Slide-Over Drawer */}
      <ModelDetailDrawer
        model={selectedModel}
        allModels={filteredModels}
        isCompared={
          selectedModel
            ? preferences.comparedModelIds.includes(selectedModel.id)
            : false
        }
        onClose={() => setSelectedModel(null)}
        onToggleCompare={handleToggleCompareModel}
        onDeleteCustomModel={handleDeleteCustomModel}
      />

      {/* Modal for Custom Local Benchmarks or Live API Import */}
      <LocalModelModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onAddCustomModel={handleAddCustomModel}
        liveCatalog={liveCatalog}
      />

      {/* Non-intrusive Action Feedback Toast */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 px-4 py-2.5 rounded-lg shadow-lg text-xs font-medium border border-slate-800 dark:border-slate-200 max-w-sm"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-400 dark:text-emerald-600 shrink-0" />
          <span>{toastMessage}</span>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            aria-label="Chiudi notifica"
            className="ml-1 opacity-70 hover:opacity-100 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
