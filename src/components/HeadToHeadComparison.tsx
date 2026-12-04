import React, { useState, useMemo } from 'react';
import {
  Scale,
  Calculator,
  Trophy,
  Zap,
  DollarSign,
  ArrowRightLeft,
} from 'lucide-react';
import { AIModelBenchmark, MetricDefinition, MetricKey } from '../types/benchmark';
import { METRIC_DEFINITIONS } from '../services/benchmarkApi';

interface HeadToHeadComparisonProps {
  models: AIModelBenchmark[];
  comparedModelIds: string[];
  onUpdateComparedIds: (nextIds: string[]) => void;
  onSelectModelDetail: (model: AIModelBenchmark) => void;
}

const CORE_PCT_KEYS = [
  'mmluPro',
  'gpqaDiamond',
  'sweBench',
  'liveCodeBench',
  'math500',
  'humanEval',
] as const;

export const HeadToHeadComparison: React.FC<HeadToHeadComparisonProps> = ({
  models,
  comparedModelIds,
  onUpdateComparedIds,
  onSelectModelDetail,
}) => {
  // Interactive Monthly Token Volume Simulator state
  const [inputMillionsPerMonth, setInputMillionsPerMonth] = useState<number>(30);
  const [outputMillionsPerMonth, setOutputMillionsPerMonth] = useState<number>(10);
  const [thirdSlotEnabled, setThirdSlotEnabled] = useState<boolean>(false);

  // Pool of models with verified benchmarks first, then all models
  const selectableModels = useMemo(() => {
    const withBench = models.filter(
      (m) => m.hasVerifiedBenchmarks !== false || m.isCustomLocal
    );
    const pool = withBench.length >= 2 ? withBench : models;
    return [...pool].sort((a, b) => (b.arenaElo ?? 0) - (a.arenaElo ?? 0));
  }, [models]);

  const activeSlots = useMemo(() => {
    const count = thirdSlotEnabled ? 3 : 2;
    const picked: AIModelBenchmark[] = [];
    for (const id of comparedModelIds) {
      const found = selectableModels.find((m) => m.id === id);
      if (found && !picked.some((p) => p.id === found.id)) {
        picked.push(found);
      }
      if (picked.length === count) break;
    }
    for (const fallback of selectableModels) {
      if (picked.length === count) break;
      if (!picked.some((p) => p.id === fallback.id)) {
        picked.push(fallback);
      }
    }
    return picked;
  }, [comparedModelIds, selectableModels, thirdSlotEnabled]);

  const handleSlotChange = (slotIdx: number, newModelId: string) => {
    const currentIds = activeSlots.map((m) => m.id);
    currentIds[slotIdx] = newModelId;
    const rest = comparedModelIds.filter((id) => !currentIds.includes(id));
    onUpdateComparedIds([...currentIds, ...rest].slice(0, 6));
  };

  const handleSwapFirstTwo = () => {
    if (activeSlots.length < 2) return;
    const currentIds = activeSlots.map((m) => m.id);
    const swapped = [currentIds[1], currentIds[0], ...currentIds.slice(2)];
    const rest = comparedModelIds.filter((id) => !swapped.includes(id));
    onUpdateComparedIds([...swapped, ...rest].slice(0, 6));
  };

  const getCompositeAvg = (m: AIModelBenchmark): number | null => {
    const vals = CORE_PCT_KEYS.map((k) => m[k]).filter(
      (v): v is number => typeof v === 'number' && !Number.isNaN(v)
    );
    if (vals.length < 2) return null;
    return Number((vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1));
  };

  const getNumericVal = (m: AIModelBenchmark, key: MetricKey): number | null => {
    if (key === 'contextWindow') return Math.round(m.contextWindow / 1000);
    const v = m[key];
    return typeof v === 'number' && !Number.isNaN(v) ? v : null;
  };

  const formatMetric = (val: number | null, def: MetricDefinition): string => {
    if (val === null) return '—';
    if (def.key === 'contextWindow') {
      return val >= 1000
        ? `${(val / 1000).toFixed(val % 1000 === 0 ? 0 : 1)}M tok`
        : `${val}k tok`;
    }
    if (def.key === 'costPer1M') return `$${val.toFixed(2)}`;
    if (def.unit === '%') return `${val.toFixed(def.decimals)}%`;
    return `${val.toFixed(def.decimals)} ${def.unit}`;
  };

  // Monthly cost calculation per slot
  const costEstimates = useMemo(() => {
    return activeSlots.map((m) => {
      const inputCost = inputMillionsPerMonth * m.costInputPer1M;
      const outputCost = outputMillionsPerMonth * m.costOutputPer1M;
      const totalMonthly = inputCost + outputCost;
      const secPer1kTokens =
        m.throughput && m.throughput > 0
          ? Number((1000 / m.throughput).toFixed(1))
          : null;
      return {
        model: m,
        inputCost,
        outputCost,
        totalMonthly,
        secPer1kTokens,
      };
    });
  }, [activeSlots, inputMillionsPerMonth, outputMillionsPerMonth]);

  const cheapestMonthly = useMemo(() => {
    if (costEstimates.length === 0) return null;
    return Math.min(...costEstimates.map((c) => c.totalMonthly));
  }, [costEstimates]);

  const mostExpensiveMonthly = useMemo(() => {
    if (costEstimates.length === 0) return null;
    return Math.max(...costEstimates.map((c) => c.totalMonthly));
  }, [costEstimates]);

  if (activeSlots.length < 2) return null;

  const baseModel = activeSlots[0];
  const baseAvg = getCompositeAvg(baseModel);

  return (
    <section
      id="confronto-diretto"
      className="studio-panel bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-xl p-5 sm:p-6 space-y-5"
    >
      {/* Header & Model Selectors */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <span className="text-[10px] font-mono uppercase tracking-widest text-blue-600 dark:text-blue-400 block">
            ANALISI DIFFERENZIALE & ROI
          </span>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Scale className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
            <span>Confronto Diretto Testa a Testa &amp; Simulatore Costi Token</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Confronta gli scarti puntuali rispetto al modello di riferimento (Colonna A) e simula la spesa API mensile sul tuo traffico reale.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleSwapFirstTwo}
            title="Inverti Modello A e Modello B"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
          >
            <ArrowRightLeft className="w-3.5 h-3.5" />
            <span>Inverti A / B</span>
          </button>

          <button
            type="button"
            onClick={() => setThirdSlotEnabled((v) => !v)}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
              thirdSlotEnabled
                ? 'bg-blue-50 dark:bg-blue-950/40 border-blue-300 dark:border-blue-800 text-blue-700 dark:text-blue-300'
                : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
            }`}
          >
            {thirdSlotEnabled ? 'Confronto a 3 Modelli' : '+ Aggiungi 3° Modello'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left 7 Cols: Side-by-Side Benchmark Delta Matrix */}
        <div className="xl:col-span-7 overflow-x-auto table-scroll">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60">
                <th className="py-2.5 px-3 font-semibold text-slate-600 dark:text-slate-300 w-44">
                  Benchmark / Specifica
                </th>
                {activeSlots.map((slotModel, idx) => (
                  <th
                    key={`${slotModel.id}-${idx}`}
                    className="py-2.5 px-3 min-w-[165px]"
                  >
                    <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-1">
                      {idx === 0
                        ? 'MODELLO A (RIFERIMENTO)'
                        : idx === 1
                        ? 'MODELLO B (SFIDANTE)'
                        : 'MODELLO C (SFIDANTE)'}
                    </div>
                    <select
                      aria-label={`Seleziona modello ${idx + 1}`}
                      value={slotModel.id}
                      onChange={(e) => handleSlotChange(idx, e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
                    >
                      {selectableModels.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name} ({m.provider})
                        </option>
                      ))}
                    </select>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/80">
              {/* Composite Average Row */}
              <tr className="bg-slate-50/70 dark:bg-slate-950/40 font-semibold">
                <td className="py-2.5 px-3 text-slate-800 dark:text-slate-200">
                  Media Benchmark (6 Test)
                </td>
                {activeSlots.map((m, idx) => {
                  const avg = getCompositeAvg(m);
                  const allAvgs = activeSlots
                    .map((s) => getCompositeAvg(s))
                    .filter((v): v is number => v !== null);
                  const best = allAvgs.length > 0 ? Math.max(...allAvgs) : null;
                  const isWinner =
                    avg !== null && best !== null && Math.abs(avg - best) < 0.01;
                  const diff =
                    idx > 0 && avg !== null && baseAvg !== null
                      ? Number((avg - baseAvg).toFixed(1))
                      : null;

                  return (
                    <td
                      key={m.id}
                      className="py-2.5 px-3 font-mono tabular-nums"
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className={
                            isWinner
                              ? 'text-amber-600 dark:text-amber-400 font-bold'
                              : 'text-slate-900 dark:text-slate-100'
                          }
                        >
                          {avg !== null ? `${avg.toFixed(1)}%` : '—'}
                        </span>
                        {diff !== null && diff !== 0 && (
                          <span
                            className={`text-[11px] ${
                              diff > 0
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-rose-600 dark:text-rose-400'
                            }`}
                          >
                            ({diff > 0 ? `+${diff.toFixed(1)}%` : `${diff.toFixed(1)}%`})
                          </span>
                        )}
                      </div>
                    </td>
                  );
                })}
              </tr>

              {/* All 10 Metric Rows */}
              {METRIC_DEFINITIONS.map((def) => {
                const rowVals = activeSlots.map((m) => getNumericVal(m, def.key));
                const validVals = rowVals.filter(
                  (v): v is number => v !== null
                );
                const bestVal =
                  validVals.length > 0
                    ? def.higherIsBetter
                      ? Math.max(...validVals)
                      : Math.min(...validVals)
                    : null;
                const baseVal = rowVals[0];

                return (
                  <tr
                    key={def.key}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-2 px-3 text-slate-700 dark:text-slate-300 font-medium">
                      {def.shortLabel}{' '}
                      <span className="font-normal text-slate-400">
                        ({def.unit})
                      </span>
                    </td>
                    {activeSlots.map((m, idx) => {
                      const val = rowVals[idx];
                      const isBest =
                        val !== null &&
                        bestVal !== null &&
                        Math.abs(val - bestVal) < 0.001;
                      const rawDiff =
                        idx > 0 && val !== null && baseVal !== null
                          ? Number((val - baseVal).toFixed(def.decimals))
                          : null;
                      const isPositiveDelta =
                        rawDiff !== null &&
                        rawDiff !== 0 &&
                        (def.higherIsBetter ? rawDiff > 0 : rawDiff < 0);

                      return (
                        <td
                          key={m.id}
                          className="py-2 px-3 font-mono tabular-nums"
                        >
                          <div className="flex items-center gap-1.5">
                            <span
                              className={
                                val === null
                                  ? 'text-slate-400 dark:text-slate-600'
                                  : isBest
                                  ? 'font-bold text-blue-600 dark:text-blue-400'
                                  : 'text-slate-800 dark:text-slate-200'
                              }
                            >
                              {formatMetric(val, def)}
                            </span>
                            {rawDiff !== null && rawDiff !== 0 && (
                              <span
                                className={`text-[11px] ${
                                  isPositiveDelta
                                    ? 'text-emerald-600 dark:text-emerald-400'
                                    : 'text-rose-600 dark:text-rose-400'
                                }`}
                              >
                                ({rawDiff > 0 ? `+${rawDiff}` : rawDiff})
                              </span>
                            )}
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Right 5 Cols: Real-World Monthly Token Cost & Throughput Calculator */}
        <div className="xl:col-span-5 bg-slate-50/80 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800 rounded-xl p-4 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
            <div>
              <span className="text-[10px] font-mono uppercase tracking-widest text-emerald-600 dark:text-emerald-400 block">
                SIMULATORE BUDGET PRODUZIONE
              </span>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                <Calculator className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>Calcolatore Costi Mensili &amp; Latenza</span>
              </h3>
            </div>
            {cheapestMonthly !== null &&
              mostExpensiveMonthly !== null &&
              mostExpensiveMonthly > cheapestMonthly && (
                <div className="text-right">
                  <span className="text-[10px] font-mono uppercase text-slate-400 block">
                    RISPARMIO POTENZIALE
                  </span>
                  <span className="text-xs font-mono tabular-nums font-bold text-emerald-600 dark:text-emerald-400">
                    -$
                    {(mostExpensiveMonthly - cheapestMonthly).toLocaleString(
                      'it-IT',
                      { minimumFractionDigits: 2, maximumFractionDigits: 2 }
                    )}
                    /mese
                  </span>
                </div>
              )}
          </div>

          {/* Volume Sliders & Preset Traffic Profiles */}
          <div className="space-y-3 text-xs">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-slate-500 dark:text-slate-400 mr-1">
                Profilo traffico:
              </span>
              {[
                { label: 'Indie (5M / 2M)', inM: 5, outM: 2 },
                { label: 'Startup (30M / 10M)', inM: 30, outM: 10 },
                { label: 'Scale-up (250M / 80M)', inM: 250, outM: 80 },
              ].map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => {
                    setInputMillionsPerMonth(preset.inM);
                    setOutputMillionsPerMonth(preset.outM);
                  }}
                  className={`px-2 py-1 rounded-md border font-medium transition-colors cursor-pointer ${
                    inputMillionsPerMonth === preset.inM &&
                    outputMillionsPerMonth === preset.outM
                      ? 'bg-white dark:bg-slate-900 border-blue-400 dark:border-blue-700 text-blue-600 dark:text-blue-400'
                      : 'bg-white/60 dark:bg-slate-900/50 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label
                  htmlFor="sim-input-tokens"
                  className="font-medium text-slate-700 dark:text-slate-300"
                >
                  Volume Token Input / Mese
                </label>
                <span className="font-mono tabular-nums font-semibold text-blue-600 dark:text-blue-400">
                  {inputMillionsPerMonth}M token
                </span>
              </div>
              <input
                id="sim-input-tokens"
                type="range"
                min={1}
                max={500}
                step={1}
                value={inputMillionsPerMonth}
                onChange={(e) => setInputMillionsPerMonth(Number(e.target.value))}
                className="w-full accent-blue-600 cursor-pointer"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label
                  htmlFor="sim-output-tokens"
                  className="font-medium text-slate-700 dark:text-slate-300"
                >
                  Volume Token Output / Mese
                </label>
                <span className="font-mono tabular-nums font-semibold text-emerald-600 dark:text-emerald-400">
                  {outputMillionsPerMonth}M token
                </span>
              </div>
              <input
                id="sim-output-tokens"
                type="range"
                min={1}
                max={250}
                step={1}
                value={outputMillionsPerMonth}
                onChange={(e) => setOutputMillionsPerMonth(Number(e.target.value))}
                className="w-full accent-emerald-600 cursor-pointer"
              />
            </div>
          </div>

          {/* Per-Model Cost & Speed Breakdown Cards */}
          <div className="space-y-2.5 pt-2">
            {costEstimates.map((est) => {
              const isCheapest =
                cheapestMonthly !== null &&
                Math.abs(est.totalMonthly - cheapestMonthly) < 0.01;
              return (
                <div
                  key={est.model.id}
                  onClick={() => onSelectModelDetail(est.model)}
                  className={`p-3 rounded-lg border transition-colors cursor-pointer ${
                    isCheapest
                      ? 'bg-emerald-50/40 dark:bg-emerald-950/20 border-emerald-300/80 dark:border-emerald-800/70'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                      {est.model.name}
                    </span>
                    <span className="text-sm font-mono tabular-nums font-bold text-slate-900 dark:text-slate-100 shrink-0">
                      $
                      {est.totalMonthly.toLocaleString('it-IT', {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                      <span className="text-[11px] font-normal text-slate-500">
                        /mese
                      </span>
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 mt-1.5 text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                    <span className="inline-flex items-center gap-1">
                      <DollarSign className="w-3 h-3 text-slate-400" />
                      In: ${est.model.costInputPer1M.toFixed(2)}/1M · Out: $
                      {est.model.costOutputPer1M.toFixed(2)}/1M
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Zap className="w-3 h-3 text-amber-500" />
                      {est.secPer1kTokens !== null
                        ? `${est.secPer1kTokens}s / 1k tok (${est.model.throughput} tok/s)`
                        : 'Velocità N/D'}
                    </span>
                  </div>

                  {isCheapest && costEstimates.length > 1 && (
                    <div className="mt-1.5 flex items-center gap-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                      <Trophy className="w-3 h-3" />
                      <span>Opzione più economica per questo volume di traffico</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
