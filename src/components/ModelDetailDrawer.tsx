import React, { useEffect, useMemo } from 'react';
import { X, Check, Plus, Trash2 } from 'lucide-react';
import { AIModelBenchmark } from '../types/benchmark';
import { METRIC_DEFINITIONS } from '../services/benchmarkApi';

interface ModelDetailDrawerProps {
  model: AIModelBenchmark | null;
  allModels: AIModelBenchmark[];
  isCompared: boolean;
  onClose: () => void;
  onToggleCompare: (modelId: string) => void;
  onDeleteCustomModel: (modelId: string) => void;
}

export const ModelDetailDrawer: React.FC<ModelDetailDrawerProps> = ({
  model,
  allModels,
  isCompared,
  onClose,
  onToggleCompare,
  onDeleteCustomModel,
}) => {
  useEffect(() => {
    if (!model) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [model, onClose]);

  const averages = useMemo(() => {
    if (allModels.length === 0) return {} as Record<string, number>;
    const sums: Record<string, number> = {};
    for (const def of METRIC_DEFINITIONS) {
      let total = 0;
      let count = 0;
      for (const m of allModels) {
        const val =
          def.key === 'contextWindow'
            ? Math.round(m.contextWindow / 1000)
            : m[def.key];
        if (typeof val === 'number' && !Number.isNaN(val)) {
          total += val;
          count++;
        }
      }
      if (count > 0) {
        sums[def.key] = total / count;
      }
    }
    return sums;
  }, [allModels]);

  if (!model) return null;

  const formatContext = (tokens: number) => {
    const k = Math.round(tokens / 1000);
    return k >= 1000 ? `${(k / 1000).toFixed(k % 1000 === 0 ? 0 : 1)}M tok` : `${k}k tok`;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="drawer-model-title"
    >
      <div
        className="w-full max-w-lg bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 h-full overflow-y-auto p-6 flex flex-col justify-between shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="space-y-6">
          {/* Drawer Header */}
          <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                <span>{model.provider}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{model.releaseDate}</span>
                <span aria-hidden="true">·</span>
                <span
                  className={
                    model.license === 'Open-Weight'
                      ? 'text-emerald-700 dark:text-emerald-400 font-medium'
                      : ''
                  }
                >
                  {model.license}
                </span>
              </div>
              <h3
                id="drawer-model-title"
                className="text-xl font-bold text-slate-900 dark:text-slate-100 mt-1"
              >
                {model.name}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-mono tabular-nums">
                Architettura: {model.parameters}
                {model.liveApiSynced ? ' · Sincronizzato con API Live' : ''}
                {model.historicalLegacyBench
                  ? ` · ${model.historicalLegacyBench.label}: ${model.historicalLegacyBench.score}${model.historicalLegacyBench.unit}`
                  : ''}
              </p>
              {model.historicalEraNote && (
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">
                  {model.historicalEraNote}
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Chiudi scheda dettaglio"
              className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Key Specs & Economics Grid */}
          <div>
            <h4 className="text-xs font-semibold text-slate-800 dark:text-slate-200 mb-3">
              Specifiche Tecniche & Costi API
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800">
                <span className="text-slate-500 dark:text-slate-400 block">
                  Arena ELO
                </span>
                <span className="text-base font-bold font-mono tabular-nums text-blue-600 dark:text-blue-400 mt-0.5 block">
                  {model.arenaElo ?? 'N/D'}
                </span>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800">
                <span className="text-slate-500 dark:text-slate-400 block">
                  Contesto Max
                </span>
                <span className="text-base font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100 mt-0.5 block">
                  {formatContext(model.contextWindow)}
                </span>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800">
                <span className="text-slate-500 dark:text-slate-400 block">
                  Velocità Output
                </span>
                <span className="text-base font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100 mt-0.5 block">
                  {model.throughput !== null ? `${model.throughput} tok/s` : 'N/D'}
                </span>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800">
                <span className="text-slate-500 dark:text-slate-400 block">
                  Input / 1M tok
                </span>
                <span className="text-sm font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100 mt-0.5 block">
                  ${model.costInputPer1M.toFixed(2)}
                </span>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800">
                <span className="text-slate-500 dark:text-slate-400 block">
                  Output / 1M tok
                </span>
                <span className="text-sm font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100 mt-0.5 block">
                  ${model.costOutputPer1M.toFixed(2)}
                </span>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800">
                <span className="text-slate-500 dark:text-slate-400 block">
                  Latenza TTFT
                </span>
                <span className="text-sm font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100 mt-0.5 block">
                  {model.ttftMs !== null ? `${model.ttftMs} ms` : 'N/D'}
                </span>
              </div>
            </div>
          </div>

          {/* Academic & Coding Benchmark Breakdown vs Dataset Mean */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                Confronto Benchmark vs Media Dataset
              </h4>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Delta su {allModels.length} modelli
              </span>
            </div>

            <div className="space-y-3.5">
              {METRIC_DEFINITIONS.filter((d) => d.unit === '%').map((def) => {
                const rawVal = model[def.key];
                const hasValue = typeof rawVal === 'number';
                const avg = hasValue ? (averages[def.key] ?? rawVal) : null;
                const delta = hasValue && avg !== null ? rawVal - avg : 0;
                const isPositive = delta >= 0;

                return (
                  <div key={def.key}>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-medium text-slate-700 dark:text-slate-300">
                        {def.label}
                      </span>
                      <div className="flex items-center gap-2 font-mono tabular-nums">
                        {hasValue ? (
                          <>
                            <span
                              className={
                                isPositive
                                  ? 'text-emerald-600 dark:text-emerald-400'
                                  : 'text-amber-600 dark:text-amber-400'
                              }
                            >
                              {isPositive ? '+' : ''}
                              {delta.toFixed(1)}
                            </span>
                            <span className="font-semibold text-slate-900 dark:text-slate-100 w-12 text-right">
                              {rawVal.toFixed(1)}%
                            </span>
                          </>
                        ) : (
                          <span className="text-slate-400 dark:text-slate-500 w-12 text-right">
                            N/D
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full bg-blue-600 dark:bg-blue-500"
                        style={{
                          width: hasValue
                            ? `${Math.min(100, Math.max(4, rawVal))}%`
                            : '0%',
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="pt-5 mt-6 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          {model.isCustomLocal ? (
            <button
              type="button"
              onClick={() => {
                onDeleteCustomModel(model.id);
                onClose();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-lg transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Elimina Locale</span>
            </button>
          ) : (
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Dati salvati localmente
            </span>
          )}

          <button
            type="button"
            onClick={() => onToggleCompare(model.id)}
            className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
              isCompared
                ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 hover:bg-slate-200 dark:hover:bg-slate-700'
                : 'bg-blue-600 text-white hover:bg-blue-700'
            }`}
          >
            {isCompared ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>Nel Confronto Radar</span>
              </>
            ) : (
              <>
                <Plus className="w-3.5 h-3.5" />
                <span>Aggiungi al Radar</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
