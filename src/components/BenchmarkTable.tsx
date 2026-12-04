import React, { useState, useMemo } from 'react';
import {
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Download,
  Copy,
  Check,
  Trash2,
  ChevronRight,
} from 'lucide-react';
import {
  AIModelBenchmark,
  MetricDefinition,
  MetricKey,
  ScoringProfileKey,
} from '../types/benchmark';
import { METRIC_DEFINITIONS } from '../services/benchmarkApi';

interface BenchmarkTableProps {
  models: AIModelBenchmark[];
  visibleMetrics: MetricKey[];
  comparedModelIds: string[];
  scoringProfile?: ScoringProfileKey;
  onChangeScoringProfile?: (profile: ScoringProfileKey) => void;
  onToggleCompareModel: (modelId: string) => void;
  onSelectModelDetail: (model: AIModelBenchmark) => void;
  onDeleteCustomModel: (modelId: string) => void;
  onExportCsv: () => void;
}

type SortField = 'name' | 'provider' | 'average' | MetricKey;

const CORE_PCT_KEYS = [
  'mmluPro',
  'gpqaDiamond',
  'sweBench',
  'liveCodeBench',
  'math500',
  'humanEval',
] as const;

export const SCORING_PROFILES: Array<{
  key: ScoringProfileKey;
  label: string;
  shortTag: string;
  weights: Record<(typeof CORE_PCT_KEYS)[number], number>;
}> = [
  {
    key: 'balanced',
    label: 'Bilanciato (6 Test)',
    shortTag: 'Media',
    weights: {
      mmluPro: 1,
      gpqaDiamond: 1,
      sweBench: 1,
      liveCodeBench: 1,
      math500: 1,
      humanEval: 1,
    },
  },
  {
    key: 'coding',
    label: 'Coding & Agenti',
    shortTag: 'Media Coding',
    weights: {
      sweBench: 0.4,
      liveCodeBench: 0.35,
      humanEval: 0.25,
      mmluPro: 0,
      gpqaDiamond: 0,
      math500: 0,
    },
  },
  {
    key: 'science',
    label: 'Scienza & Math',
    shortTag: 'Media STEM',
    weights: {
      gpqaDiamond: 0.4,
      math500: 0.4,
      mmluPro: 0.2,
      sweBench: 0,
      liveCodeBench: 0,
      humanEval: 0,
    },
  },
  {
    key: 'general',
    label: 'Ragionamento',
    shortTag: 'Media Logic',
    weights: {
      mmluPro: 0.45,
      gpqaDiamond: 0.35,
      math500: 0.2,
      sweBench: 0,
      liveCodeBench: 0,
      humanEval: 0,
    },
  },
];

export const BenchmarkTable: React.FC<BenchmarkTableProps> = ({
  models,
  visibleMetrics,
  comparedModelIds,
  scoringProfile = 'balanced',
  onChangeScoringProfile,
  onToggleCompareModel,
  onSelectModelDetail,
  onDeleteCustomModel,
  onExportCsv,
}) => {
  const [sortField, setSortField] = useState<SortField>('arenaElo');
  const [sortAsc, setSortAsc] = useState<boolean>(false);
  const [copiedMarkdown, setCopiedMarkdown] = useState<boolean>(false);

  const activeProfileDef = useMemo(
    () =>
      SCORING_PROFILES.find((p) => p.key === scoringProfile) ||
      SCORING_PROFILES[0],
    [scoringProfile]
  );

  const activeMetricDefs: MetricDefinition[] = useMemo(
    () => METRIC_DEFINITIONS.filter((d) => visibleMetrics.includes(d.key)),
    [visibleMetrics]
  );

  const getCompositeAverage = useMemo(
    () => (model: AIModelBenchmark): number | null => {
      let weightedSum = 0;
      let totalWeight = 0;
      let presentCount = 0;
      for (const k of CORE_PCT_KEYS) {
        const w = activeProfileDef.weights[k];
        const v = model[k];
        if (w > 0 && typeof v === 'number' && !Number.isNaN(v)) {
          weightedSum += v * w;
          totalWeight += w;
          presentCount++;
        }
      }
      if (presentCount < 2 || totalWeight <= 0) return null;
      return Number((weightedSum / totalWeight).toFixed(1));
    },
    [activeProfileDef]
  );

  const getNumericMetric = (
    model: AIModelBenchmark,
    key: MetricKey
  ): number | null => {
    if (key === 'contextWindow') return Math.round(model.contextWindow / 1000);
    const raw = model[key];
    return typeof raw === 'number' && !Number.isNaN(raw) ? raw : null;
  };

  // Compute column leaders to highlight top performers with clean typographic emphasis
  const bestByMetric = useMemo(() => {
    const map: Partial<Record<MetricKey, number>> = {};
    if (models.length === 0) return map;

    for (const def of activeMetricDefs) {
      const values = models
        .map((m) => getNumericMetric(m, def.key))
        .filter((v): v is number => v !== null);
      if (values.length > 0) {
        map[def.key] = def.higherIsBetter
          ? Math.max(...values)
          : Math.min(...values);
      }
    }
    return map;
  }, [models, activeMetricDefs]);

  const bestAverage = useMemo(() => {
    const avgs = models
      .map((m) => getCompositeAverage(m))
      .filter((v): v is number => v !== null);
    return avgs.length > 0 ? Math.max(...avgs) : null;
  }, [models, getCompositeAverage]);

  const sortedModels = useMemo(() => {
    const copy = [...models];
    copy.sort((a, b) => {
      if (sortField === 'name' || sortField === 'provider') {
        const cmp = a[sortField].localeCompare(b[sortField]);
        return sortAsc ? cmp : -cmp;
      }
      const valA =
        sortField === 'average'
          ? getCompositeAverage(a)
          : getNumericMetric(a, sortField);
      const valB =
        sortField === 'average'
          ? getCompositeAverage(b)
          : getNumericMetric(b, sortField);
      if (valA === null && valB === null) return 0;
      if (valA === null) return 1;
      if (valB === null) return -1;
      return sortAsc ? valA - valB : valB - valA;
    });
    return copy;
  }, [models, sortField, sortAsc, getCompositeAverage]);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      if (field === 'average') {
        setSortAsc(false);
      } else {
        const def = METRIC_DEFINITIONS.find((d) => d.key === field);
        setSortAsc(def ? !def.higherIsBetter : true);
      }
    }
  };

  const handleCopyMarkdown = () => {
    const headers = [
      'Rank',
      'Modello',
      'Provider',
      'Rilascio',
      'Licenza',
      'Media (%)',
      ...activeMetricDefs.map((d) => `${d.shortLabel} (${d.unit})`),
    ];
    const sep = headers.map(() => '---');
    const rows = sortedModels.map((m, i) => {
      const avg = getCompositeAverage(m);
      return [
        `#${i + 1}`,
        m.name,
        m.provider,
        m.releaseDate,
        m.license,
        avg !== null ? `${avg.toFixed(1)}%` : '—',
        ...activeMetricDefs.map((d) => {
          const v = getNumericMetric(m, d.key);
          return v !== null ? v.toFixed(d.decimals) : '—';
        }),
      ];
    });

    const md = [
      `| ${headers.join(' | ')} |`,
      `| ${sep.join(' | ')} |`,
      ...rows.map((r) => `| ${r.join(' | ')} |`),
    ].join('\n');

    navigator.clipboard?.writeText(md);
    setCopiedMarkdown(true);
    setTimeout(() => setCopiedMarkdown(false), 2000);
  };

  const renderSortIcon = (field: SortField) => {
    if (sortField !== field) {
      return <ArrowUpDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />;
    }
    return sortAsc ? (
      <ArrowUp className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
    ) : (
      <ArrowDown className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
    );
  };

  const formatMetricCell = (val: number | null, def: MetricDefinition) => {
    if (val === null) return '—';
    if (def.key === 'contextWindow') {
      return val >= 1000
        ? `${(val / 1000).toFixed(val % 1000 === 0 ? 0 : 1)}M`
        : `${val}k`;
    }
    if (def.key === 'costPer1M') {
      return `$${val.toFixed(def.decimals)}`;
    }
    return val.toFixed(def.decimals);
  };

  return (
    <section
      id="tabella"
      className="studio-panel bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-xl overflow-hidden"
    >
      {/* Table Header & Local Export Actions */}
      <div className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <span className="text-[10px] font-mono uppercase tracking-widest text-blue-600 dark:text-blue-400 block">
            CLASSIFICA MULTI-BENCHMARK
          </span>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            Tabella Comparativa Dinamica ({sortedModels.length} modelli)
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Clicca su un modello per aprire la scheda tecnica completa o sulle intestazioni per riordinare. I record di colonna sono evidenziati in blu.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
          {/* Use-Case Weighted Scoring Profile Selector */}
          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg text-xs">
            {SCORING_PROFILES.map((prof) => (
              <button
                key={prof.key}
                type="button"
                onClick={() => {
                  onChangeScoringProfile?.(prof.key);
                  setSortField('average');
                  setSortAsc(false);
                }}
                title={`Ricalcola la colonna Media (%) con pesi ottimizzati per: ${prof.label}`}
                className={`px-2.5 py-1 rounded-md font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  scoringProfile === prof.key
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {prof.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleCopyMarkdown}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copiedMarkdown ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>Markdown Copiato</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copia Markdown</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Esporta CSV ({sortedModels.length})</span>
          </button>
        </div>
      </div>

      {/* High-Density Data Grid with Sticky First Column for Mobile/Tablet */}
      <div className="overflow-x-auto table-scroll">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 text-xs font-semibold text-slate-600 dark:text-slate-300">
              <th
                className="py-3 pl-4 pr-2 w-10 text-center"
                title="Includi nel grafico Radar"
              >
                Radar
              </th>
              <th className="py-3 px-2 w-10 text-right font-mono text-slate-400">
                #
              </th>
              <th className="py-3 px-4 min-w-[230px] sticky left-0 z-10 bg-slate-50 dark:bg-slate-950/95 border-r border-slate-200/70 dark:border-slate-800/80">
                <button
                  type="button"
                  onClick={() => handleSort('name')}
                  className="inline-flex items-center gap-1.5 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                >
                  <span>Modello & Architettura</span>
                  {renderSortIcon('name')}
                </button>
              </th>
              <th
                className="py-3 px-3.5 text-right whitespace-nowrap bg-slate-100/70 dark:bg-slate-900/80"
                title={`Media composita ponderata (${activeProfileDef.label})`}
              >
                <button
                  type="button"
                  onClick={() => handleSort('average')}
                  className="inline-flex items-center justify-end gap-1 hover:text-slate-900 dark:hover:text-white cursor-pointer ml-auto"
                >
                  <span>
                    {activeProfileDef.shortTag}{' '}
                    <span className="font-normal text-slate-400">(%)</span>
                  </span>
                  {renderSortIcon('average')}
                </button>
              </th>
              {activeMetricDefs.map((def) => (
                <th
                  key={def.key}
                  className="py-3 px-3.5 text-right whitespace-nowrap"
                  title={def.description}
                >
                  <button
                    type="button"
                    onClick={() => handleSort(def.key)}
                    className="inline-flex items-center justify-end gap-1 hover:text-slate-900 dark:hover:text-white cursor-pointer ml-auto"
                  >
                    <span>
                      {def.shortLabel}{' '}
                      <span className="font-normal text-slate-400">
                        ({def.unit})
                      </span>
                    </span>
                    {renderSortIcon(def.key)}
                  </button>
                </th>
              ))}
              <th className="py-3 px-4 text-right w-14">Dettagli</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/80 text-xs">
            {sortedModels.length === 0 ? (
              <tr>
                <td
                  colSpan={activeMetricDefs.length + 5}
                  className="py-12 px-6 text-center text-slate-500 dark:text-slate-400"
                >
                  Nessun modello trovato con i filtri attuali. Prova ad ampliare il budget massimo o la finestra di contesto.
                </td>
              </tr>
            ) : (
              sortedModels.map((model, index) => {
                const isCompared = comparedModelIds.includes(model.id);
                const radarMetricCount = [
                  model.mmluPro,
                  model.gpqaDiamond,
                  model.sweBench,
                  model.liveCodeBench,
                  model.math500,
                  model.humanEval,
                ].filter((v) => typeof v === 'number').length;
                const canCompareRadar = radarMetricCount >= 3;
                const rowBgClass = isCompared && canCompareRadar
                  ? 'bg-blue-50/40 dark:bg-blue-950/25'
                  : 'bg-white dark:bg-slate-900';

                return (
                  <tr
                    key={model.id}
                    className={`group transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50 ${rowBgClass}`}
                  >
                    <td className="py-3 pl-4 pr-2 text-center">
                      <input
                        type="checkbox"
                        checked={isCompared && canCompareRadar}
                        disabled={!canCompareRadar}
                        onChange={() =>
                          canCompareRadar && onToggleCompareModel(model.id)
                        }
                        title={
                          canCompareRadar
                            ? `Includi ${model.name} nel grafico Radar`
                            : 'Benchmark completi non ancora pubblicati per il grafico Radar'
                        }
                        aria-label={`Confronta ${model.name} nel grafico`}
                        className={`w-4 h-4 rounded border-slate-300 dark:border-slate-700 text-blue-600 focus:ring-blue-500 ${
                          canCompareRadar
                            ? 'cursor-pointer'
                            : 'opacity-30 cursor-not-allowed'
                        }`}
                      />
                    </td>

                    <td
                      className={`py-3 px-2 text-right font-mono tabular-nums ${
                        index === 0
                          ? 'font-bold text-amber-600 dark:text-amber-400'
                          : index < 3
                          ? 'font-semibold text-blue-600 dark:text-blue-400'
                          : 'text-slate-400 dark:text-slate-500'
                      }`}
                    >
                      {String(index + 1).padStart(2, '0')}
                    </td>

                    <td
                      className={`py-3 px-4 sticky left-0 z-10 border-r border-slate-200/60 dark:border-slate-800/70 transition-colors group-hover:bg-slate-50 dark:group-hover:bg-slate-800/90 ${
                        isCompared
                          ? 'bg-blue-50/90 dark:bg-slate-900'
                          : 'bg-white dark:bg-slate-900'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onSelectModelDetail(model)}
                        className="text-left group/btn cursor-pointer block w-full"
                      >
                        <div className="font-semibold text-slate-900 dark:text-slate-100 group-hover/btn:text-blue-600 dark:group-hover/btn:text-blue-400 transition-colors">
                          {model.name}
                        </div>
                        {/* Clean unboxed metadata with typographic separators */}
                        <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          <span>{model.provider}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums text-slate-600 dark:text-slate-300">
                            {model.releaseDate}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span
                            className={
                              model.license === 'Open-Weight'
                                ? 'text-emerald-700 dark:text-emerald-400 font-medium'
                                : 'text-slate-600 dark:text-slate-400'
                            }
                          >
                            {model.license}
                          </span>
                          {model.liveApiSynced && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-blue-600 dark:text-blue-400">
                                API Sync
                              </span>
                            </>
                          )}
                        </div>
                      </button>
                    </td>

                    {/* Composite Average Column */}
                    {(() => {
                      const avg = getCompositeAverage(model);
                      const isBestAvg =
                        avg !== null &&
                        bestAverage !== null &&
                        Math.abs(avg - bestAverage) < 0.01;
                      const pctAvg =
                        avg !== null ? Math.min(100, Math.max(4, avg)) : 0;
                      return (
                        <td className="py-3 px-3.5 text-right font-mono tabular-nums align-middle bg-slate-50/50 dark:bg-slate-950/30">
                          <div className="flex flex-col items-end gap-1">
                            <span
                              className={
                                avg === null
                                  ? 'text-slate-400 dark:text-slate-600'
                                  : isBestAvg
                                  ? 'font-bold text-amber-600 dark:text-amber-400 underline decoration-amber-500/40 underline-offset-4'
                                  : 'font-semibold text-slate-900 dark:text-slate-100'
                              }
                            >
                              {avg !== null ? `${avg.toFixed(1)}%` : '—'}
                            </span>
                            {avg !== null && (
                              <div className="w-16 h-1 bg-slate-200/80 dark:bg-slate-800 rounded-full overflow-hidden">
                                <div
                                  className={`h-full rounded-full ${
                                    isBestAvg
                                      ? 'bg-amber-500'
                                      : 'bg-blue-600 dark:bg-blue-500'
                                  }`}
                                  style={{ width: `${pctAvg}%` }}
                                />
                              </div>
                            )}
                          </div>
                        </td>
                      );
                    })()}

                    {activeMetricDefs.map((def) => {
                      const val = getNumericMetric(model, def.key);
                      const isBest =
                        val !== null &&
                        bestByMetric[def.key] !== undefined &&
                        Math.abs(val - bestByMetric[def.key]!) < 0.001;
                      const formatted = formatMetricCell(val, def);
                      const pct =
                        val !== null
                          ? Math.min(100, Math.max(4, (val / def.maxScale) * 100))
                          : 0;

                      return (
                        <td
                          key={def.key}
                          className="py-3 px-3.5 text-right font-mono tabular-nums align-middle"
                        >
                          <div className="flex flex-col items-end gap-1">
                            <span
                              className={
                                val === null
                                  ? 'text-slate-400 dark:text-slate-600'
                                  : isBest
                                  ? 'font-bold text-blue-600 dark:text-blue-400 underline decoration-blue-500/40 underline-offset-4'
                                  : 'text-slate-800 dark:text-slate-200'
                              }
                            >
                              {formatted}
                            </span>
                            {def.unit === '%' && val !== null && (
                              <div className="w-16 h-1 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                                <div
                                  className={`h-full rounded-full ${
                                    isBest
                                      ? 'bg-blue-600 dark:bg-blue-400'
                                      : 'bg-slate-400 dark:bg-slate-600'
                                  }`}
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                            )}
                          </div>
                        </td>
                      );
                    })}

                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center justify-end gap-1">
                        {model.isCustomLocal && (
                          <button
                            type="button"
                            onClick={() => onDeleteCustomModel(model.id)}
                            title="Rimuovi modello locale"
                            className="p-1.5 text-slate-400 hover:text-red-600 dark:hover:text-red-400 rounded-md cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onSelectModelDetail(model)}
                          title={`Apri dettagli di ${model.name}`}
                          aria-label={`Apri dettagli di ${model.name}`}
                          className="p-1.5 text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 rounded-md cursor-pointer"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
};
