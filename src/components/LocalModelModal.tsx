import React, { useState, useEffect } from 'react';
import { X, Plus, CloudDownload, ShieldCheck } from 'lucide-react';
import { AIModelBenchmark, LiveCatalogItem } from '../types/benchmark';

interface LocalModelModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddCustomModel: (model: AIModelBenchmark) => void;
  liveCatalog: LiveCatalogItem[];
}

export const LocalModelModal: React.FC<LocalModelModalProps> = ({
  isOpen,
  onClose,
  onAddCustomModel,
  liveCatalog,
}) => {
  const [activeTab, setActiveTab] = useState<'custom' | 'apiCatalog'>('custom');
  const [name, setName] = useState('');
  const [provider, setProvider] = useState('Locale / Custom');
  const [license, setLicense] = useState<'Open-Weight' | 'Proprietario'>('Open-Weight');
  const [parameters, setParameters] = useState('32B');
  const [contextWindowK, setContextWindowK] = useState(256);
  const [costPer1M, setCostPer1M] = useState(0.5);
  const [throughput, setThroughput] = useState(130);
  const [mmluPro, setMmluPro] = useState(88.5);
  const [gpqaDiamond, setGpqaDiamond] = useState(87.0);
  const [sweBench, setSweBench] = useState(78.0);
  const [liveCodeBench, setLiveCodeBench] = useState(82.0);
  const [math500, setMath500] = useState(95.0);
  const [humanEval, setHumanEval] = useState(94.5);
  const [arenaElo, setArenaElo] = useState(1465);
  const [catalogSearch, setCatalogSearch] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleCreateCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const safeNum = (val: number, fallback: number) =>
      Number.isFinite(val) ? val : fallback;

    const newModel: AIModelBenchmark = {
      id: `local-${Date.now()}`,
      name: name.trim(),
      provider: provider.trim() || 'Locale',
      license,
      releaseDate: new Date().toISOString().slice(0, 7),
      parameters: parameters.trim() || 'Custom',
      contextWindow: Math.max(1000, safeNum(Number(contextWindowK), 128) * 1000),
      costInputPer1M: Math.max(0, safeNum(Number(costPer1M), 0)),
      costOutputPer1M: Math.max(0, safeNum(Number(costPer1M), 0)),
      costPer1M: Math.max(0, safeNum(Number(costPer1M), 0)),
      throughput: Math.max(1, safeNum(Number(throughput), 100)),
      ttftMs: 250,
      mmluPro: Math.min(100, Math.max(0, safeNum(Number(mmluPro), 0))),
      gpqaDiamond: Math.min(100, Math.max(0, safeNum(Number(gpqaDiamond), 0))),
      sweBench: Math.min(100, Math.max(0, safeNum(Number(sweBench), 0))),
      liveCodeBench: Math.min(100, Math.max(0, safeNum(Number(liveCodeBench), 0))),
      math500: Math.min(100, Math.max(0, safeNum(Number(math500), 0))),
      humanEval: Math.min(100, Math.max(0, safeNum(Number(humanEval), 0))),
      arenaElo: Math.max(800, safeNum(Number(arenaElo), 1400)),
      hasVerifiedBenchmarks: true,
      isCustomLocal: true,
    };

    onAddCustomModel(newModel);
    setName('');
    onClose();
  };

  const handleImportFromLiveApi = (item: LiveCatalogItem) => {
    const blendedCost = Number(
      ((item.promptCostPer1M * 3 + item.completionCostPer1M) / 4).toFixed(2)
    );
    const isHf = item.source === 'HuggingFace Hub API';

    const importedModel: AIModelBenchmark = {
      id: `api-${item.id.replace(/[^a-zA-Z0-9-_]/g, '-')}-${Date.now().toString().slice(-4)}`,
      openRouterId: !isHf ? item.id : undefined,
      hfRepoId: isHf ? item.id : undefined,
      name: item.name,
      provider: item.provider,
      license: isHf || blendedCost === 0 ? 'Open-Weight' : 'Proprietario',
      releaseDate: new Date().toISOString().slice(0, 7),
      parameters: isHf ? 'Open HF Repo' : 'OpenRouter Live',
      contextWindow: item.contextLength || 128000,
      costInputPer1M: item.promptCostPer1M,
      costOutputPer1M: item.completionCostPer1M,
      costPer1M: blendedCost,
      throughput: null,
      ttftMs: null,
      mmluPro: null,
      gpqaDiamond: null,
      sweBench: null,
      liveCodeBench: null,
      math500: null,
      humanEval: null,
      arenaElo: null,
      hfDownloads: item.downloads,
      hfLikes: item.likes,
      liveApiSynced: true,
      hasVerifiedBenchmarks: false,
      isCustomLocal: true,
    };

    onAddCustomModel(importedModel);
    onClose();
  };

  const filteredCatalog = liveCatalog.filter(
    (item) =>
      item.name.toLowerCase().includes(catalogSearch.toLowerCase()) ||
      item.provider.toLowerCase().includes(catalogSearch.toLowerCase())
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-local-model-title"
    >
      <div
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h3
              id="modal-local-model-title"
              className="text-base font-semibold text-slate-900 dark:text-slate-100"
            >
              Aggiungi Benchmark Locale o Importa da API Live
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>
                100% Client-Side: i dati inseriti restano esclusivamente nella memoria locale del tuo browser.
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            aria-label="Chiudi finestra"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg my-4">
          <button
            type="button"
            onClick={() => setActiveTab('custom')}
            className={`flex-1 py-1.5 px-3 text-xs font-medium rounded-md transition-colors cursor-pointer ${
              activeTab === 'custom'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Inserisci Benchmark Personalizzato
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('apiCatalog')}
            className={`flex-1 py-1.5 px-3 text-xs font-medium rounded-md transition-colors cursor-pointer ${
              activeTab === 'apiCatalog'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Catalogo Live OpenRouter & Hugging Face ({liveCatalog.length})
          </button>
        </div>

        {activeTab === 'custom' ? (
          <form onSubmit={handleCreateCustom} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Nome Modello *
                </label>
                <input
                  type="text"
                  required
                  placeholder="es. Claude-5.5-FineTune o Llama-4-Scout-Q4"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Provider / Organizzazione
                </label>
                <input
                  type="text"
                  value={provider}
                  onChange={(e) => setProvider(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Licenza
                </label>
                <select
                  value={license}
                  onChange={(e) => setLicense(e.target.value as 'Open-Weight' | 'Proprietario')}
                  className="w-full px-3 py-2 text-xs rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                >
                  <option value="Open-Weight">Open-Weight (Open Source)</option>
                  <option value="Proprietario">Proprietario</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Parametri Architettura
                </label>
                <input
                  type="text"
                  value={parameters}
                  onChange={(e) => setParameters(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  MMLU-Pro (%)
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  max="100"
                  value={mmluPro}
                  onChange={(e) => setMmluPro(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 text-xs font-mono rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  GPQA Diamond (%)
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  max="100"
                  value={gpqaDiamond}
                  onChange={(e) => setGpqaDiamond(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 text-xs font-mono rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  SWE-bench (%)
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  max="100"
                  value={sweBench}
                  onChange={(e) => setSweBench(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 text-xs font-mono rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  LiveCodeBench (%)
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  max="100"
                  value={liveCodeBench}
                  onChange={(e) => setLiveCodeBench(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 text-xs font-mono rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  MATH-500 (%)
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  max="100"
                  value={math500}
                  onChange={(e) => setMath500(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 text-xs font-mono rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  HumanEval (%)
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  max="100"
                  value={humanEval}
                  onChange={(e) => setHumanEval(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 text-xs font-mono rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Arena ELO (pt)
                </label>
                <input
                  type="number"
                  step="1"
                  value={arenaElo}
                  onChange={(e) => setArenaElo(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 text-xs font-mono rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Costo ($ / 1M tok)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={costPer1M}
                  onChange={(e) => setCostPer1M(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 text-xs font-mono rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Velocità (tok/s)
                </label>
                <input
                  type="number"
                  step="1"
                  min="1"
                  value={throughput}
                  onChange={(e) => setThroughput(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 text-xs font-mono rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Contesto (k token)
                </label>
                <input
                  type="number"
                  step="1"
                  min="4"
                  value={contextWindowK}
                  onChange={(e) => setContextWindowK(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 text-xs font-mono rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
              >
                Annulla
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Salva in Locale</span>
              </button>
            </div>
          </form>
        ) : (
          <div className="space-y-3">
            <input
              type="text"
              placeholder="Cerca nel feed live OpenRouter / Hugging Face (es. mistral, llama, qwen, claude)..."
              value={catalogSearch}
              onChange={(e) => setCatalogSearch(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
            />
            <div className="max-h-80 overflow-y-auto divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg">
              {filteredCatalog.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500">
                  Nessun modello trovato nel feed API live.
                </div>
              ) : (
                filteredCatalog.map((item) => (
                  <div
                    key={`${item.source}-${item.id}`}
                    className="p-3 flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/50"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {item.name}
                      </p>
                      <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-mono tabular-nums">
                        <span>{item.provider}</span>
                        <span aria-hidden="true">·</span>
                        <span>{item.source}</span>
                        <span aria-hidden="true">·</span>
                        <span>{Math.round(item.contextLength / 1000)}k ctx</span>
                        {item.promptCostPer1M > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>${item.promptCostPer1M}/1M in</span>
                          </>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleImportFromLiveApi(item)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900/50 rounded-lg shrink-0 cursor-pointer"
                    >
                      <CloudDownload className="w-3.5 h-3.5" />
                      <span>Importa</span>
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
