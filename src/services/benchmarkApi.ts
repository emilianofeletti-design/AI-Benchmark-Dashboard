import {
  AIModelBenchmark,
  CacheStats,
  FilterPreferences,
  LiveCatalogItem,
  MetricDefinition,
  MetricKey,
} from '../types/benchmark';

export const METRIC_DEFINITIONS: MetricDefinition[] = [
  {
    key: 'mmluPro',
    label: 'MMLU-Pro (Conoscenza & Ragionamento)',
    shortLabel: 'MMLU-Pro',
    unit: '%',
    category: 'reasoning',
    description:
      'Benchmark multidisciplinare avanzato con 10 opzioni di risposta su 14 domini accademici.',
    higherIsBetter: true,
    isRadarMetric: true,
    maxScale: 100,
    decimals: 1,
  },
  {
    key: 'gpqaDiamond',
    label: 'GPQA Diamond (Scienze PhD)',
    shortLabel: 'GPQA Diamond',
    unit: '%',
    category: 'reasoning',
    description:
      'Domande di livello dottorato in fisica, chimica e biologia validate da esperti.',
    higherIsBetter: true,
    isRadarMetric: true,
    maxScale: 100,
    decimals: 1,
  },
  {
    key: 'sweBench',
    label: 'SWE-bench Verified (Ingegneria Software)',
    shortLabel: 'SWE-bench',
    unit: '%',
    category: 'coding',
    description:
      'Risoluzione autonoma di issue reali verificate su repository GitHub open-source.',
    higherIsBetter: true,
    isRadarMetric: true,
    maxScale: 100,
    decimals: 1,
  },
  {
    key: 'liveCodeBench',
    label: 'LiveCodeBench (Coding & Algoritmi)',
    shortLabel: 'LiveCodeBench',
    unit: '%',
    category: 'coding',
    description:
      'Problemi di programmazione competitiva recenti (LeetCode, AtCoder, CodeForces) anti-contaminazione.',
    higherIsBetter: true,
    isRadarMetric: true,
    maxScale: 100,
    decimals: 1,
  },
  {
    key: 'math500',
    label: 'MATH-500 (Matematica Avanzata)',
    shortLabel: 'MATH-500',
    unit: '%',
    category: 'reasoning',
    description:
      'Sottoinsieme standard MATH-500 (algebra, calcolo, geometria) valutato senza tool esterni; distinto da AIME.',
    higherIsBetter: true,
    isRadarMetric: true,
    maxScale: 100,
    decimals: 1,
  },
  {
    key: 'humanEval',
    label: 'HumanEval+ (Sintesi Codice)',
    shortLabel: 'HumanEval+',
    unit: '%',
    category: 'coding',
    description:
      'Valutazione funzionale rigorosa pass@1 nella generazione di codice verificato.',
    higherIsBetter: true,
    isRadarMetric: true,
    maxScale: 100,
    decimals: 1,
  },
  {
    key: 'arenaElo',
    label: 'Leaderboard ELO (Preferenza Umana)',
    shortLabel: 'Arena ELO',
    unit: 'pt',
    category: 'reasoning',
    description:
      'Punteggio ELO calcolato su confronti ciechi A/B aggiornati e dataset ALL-Bench.',
    higherIsBetter: true,
    isRadarMetric: false,
    maxScale: 1600,
    decimals: 0,
  },
  {
    key: 'throughput',
    label: 'Velocità Generazione (Throughput)',
    shortLabel: 'Velocità',
    unit: 'tok/s',
    category: 'efficiency',
    description: 'Token generati al secondo in output medio su API standard.',
    higherIsBetter: true,
    isRadarMetric: false,
    maxScale: 320,
    decimals: 0,
  },
  {
    key: 'costPer1M',
    label: 'Costo Blended ($ / 1M Token)',
    shortLabel: 'Costo / 1M',
    unit: '$',
    category: 'efficiency',
    description:
      'Prezzo combinato per 1 milione di token (rapporto 3:1 input/output, sincronizzato via OpenRouter API).',
    higherIsBetter: false,
    isRadarMetric: false,
    maxScale: 50,
    decimals: 2,
  },
  {
    key: 'contextWindow',
    label: 'Finestra di Contesto',
    shortLabel: 'Contesto',
    unit: 'k tok',
    category: 'efficiency',
    description:
      'Capacità massima della memoria di contesto in migliaia di token.',
    higherIsBetter: true,
    isRadarMetric: false,
    maxScale: 2000,
    decimals: 0,
  },
];

// Up-to-date late-2026 frontier & open-weight baseline, mapped 1:1 to live OpenRouter IDs
export const BASELINE_MODELS: AIModelBenchmark[] = [
  {
    id: 'gpt-6-2-astra',
    openRouterId: 'openai/gpt-6.2-astra',
    name: 'GPT-6.2 Astra',
    provider: 'OpenAI',
    license: 'Proprietario',
    releaseDate: '2026-11',
    parameters: 'Frontier Reasoning',
    contextWindow: 1050000,
    costInputPer1M: 8.0,
    costOutputPer1M: 40.0,
    costPer1M: 16.0,
    throughput: 112,
    ttftMs: 340,
    mmluPro: 94.6,
    gpqaDiamond: 97.0,
    sweBench: 87.4,
    liveCodeBench: 91.2,
    math500: 99.8,
    humanEval: 98.4,
    arenaElo: 1534,
    hasVerifiedBenchmarks: true,
  },
  {
    id: 'claude-fable-5-2',
    openRouterId: 'anthropic/claude-fable-5.2',
    name: 'Claude Fable 5.2',
    provider: 'Anthropic',
    license: 'Proprietario',
    releaseDate: '2026-11',
    parameters: 'Long-Horizon Agent',
    contextWindow: 1000000,
    costInputPer1M: 8.0,
    costOutputPer1M: 40.0,
    costPer1M: 16.0,
    throughput: 98,
    ttftMs: 330,
    mmluPro: 93.1,
    gpqaDiamond: 94.2,
    sweBench: 94.4,
    liveCodeBench: 88.9,
    math500: 98.6,
    humanEval: 98.6,
    arenaElo: 1531,
    hasVerifiedBenchmarks: true,
  },
  {
    id: 'gemini-4-carbon',
    openRouterId: 'google/gemini-4-carbon',
    name: 'Gemini 4 Carbon',
    provider: 'Google',
    license: 'Proprietario',
    releaseDate: '2026-11',
    parameters: 'Frontier Multimodal',
    contextWindow: 1048576,
    costInputPer1M: 4.0,
    costOutputPer1M: 20.0,
    costPer1M: 8.0,
    throughput: 124,
    ttftMs: 310,
    mmluPro: 93.4,
    gpqaDiamond: 95.8,
    sweBench: 84.6,
    liveCodeBench: 89.2,
    math500: 98.8,
    humanEval: 97.6,
    arenaElo: 1528,
    hasVerifiedBenchmarks: true,
  },
  {
    id: 'gpt-6-2-sol',
    openRouterId: 'openai/gpt-6.2-sol',
    name: 'GPT-6.2 Sol',
    provider: 'OpenAI',
    license: 'Proprietario',
    releaseDate: '2026-11',
    parameters: 'High-Efficiency Frontier',
    contextWindow: 1050000,
    costInputPer1M: 2.0,
    costOutputPer1M: 10.0,
    costPer1M: 4.0,
    throughput: 156,
    ttftMs: 245,
    mmluPro: 92.6,
    gpqaDiamond: 94.8,
    sweBench: 85.8,
    liveCodeBench: 89.6,
    math500: 98.6,
    humanEval: 97.6,
    arenaElo: 1518,
    hasVerifiedBenchmarks: true,
  },
  {
    id: 'gemini-4-neon',
    openRouterId: 'google/gemini-4-neon',
    name: 'Gemini 4 Neon',
    provider: 'Google',
    license: 'Proprietario',
    releaseDate: '2026-11',
    parameters: 'High-Speed Frontier',
    contextWindow: 1048576,
    costInputPer1M: 3.0,
    costOutputPer1M: 15.0,
    costPer1M: 6.0,
    throughput: 182,
    ttftMs: 220,
    mmluPro: 91.8,
    gpqaDiamond: 94.6,
    sweBench: 82.8,
    liveCodeBench: 88.1,
    math500: 98.4,
    humanEval: 96.9,
    arenaElo: 1514,
    hasVerifiedBenchmarks: true,
  },
  {
    id: 'claude-opus-5-5',
    openRouterId: 'anthropic/claude-opus-5.5',
    name: 'Claude Opus 5.5',
    provider: 'Anthropic',
    license: 'Proprietario',
    releaseDate: '2026-09',
    parameters: 'Frontier Agentic',
    contextWindow: 1000000,
    costInputPer1M: 4.0,
    costOutputPer1M: 20.0,
    costPer1M: 8.0,
    throughput: 90,
    ttftMs: 390,
    mmluPro: 92.8,
    gpqaDiamond: 92.6,
    sweBench: 93.2,
    liveCodeBench: 87.5,
    math500: 98.1,
    humanEval: 98.4,
    arenaElo: 1511,
    hasVerifiedBenchmarks: true,
  },
  {
    id: 'gpt-6-astra',
    openRouterId: 'openai/gpt-6-astra',
    name: 'GPT-6 Astra',
    provider: 'OpenAI',
    license: 'Proprietario',
    releaseDate: '2026-09',
    parameters: 'Frontier Reasoning',
    contextWindow: 1050000,
    costInputPer1M: 10.0,
    costOutputPer1M: 50.0,
    costPer1M: 20.0,
    throughput: 104,
    ttftMs: 360,
    mmluPro: 93.8,
    gpqaDiamond: 96.3,
    sweBench: 86.0,
    liveCodeBench: 90.1,
    math500: 99.1,
    humanEval: 98.0,
    arenaElo: 1516,
    hasVerifiedBenchmarks: true,
  },
  {
    id: 'muse-wonder',
    openRouterId: 'meta/muse-wonder',
    name: 'Meta Muse Wonder',
    provider: 'Meta AI',
    license: 'Proprietario',
    releaseDate: '2026-10',
    parameters: 'Frontier Multimodal',
    contextWindow: 1048576,
    costInputPer1M: 4.0,
    costOutputPer1M: 20.0,
    costPer1M: 8.0,
    throughput: 132,
    ttftMs: 260,
    mmluPro: 91.2,
    gpqaDiamond: 92.1,
    sweBench: 82.4,
    liveCodeBench: 85.4,
    math500: 97.1,
    humanEval: 96.5,
    arenaElo: 1512,
    hasVerifiedBenchmarks: true,
  },
  {
    id: 'gemini-4-argon',
    openRouterId: 'google/gemini-4-argon',
    name: 'Gemini 4 Argon',
    provider: 'Google',
    license: 'Proprietario',
    releaseDate: '2026-10',
    parameters: 'Balanced Multimodal',
    contextWindow: 1048576,
    costInputPer1M: 4.0,
    costOutputPer1M: 20.0,
    costPer1M: 8.0,
    throughput: 140,
    ttftMs: 270,
    mmluPro: 91.6,
    gpqaDiamond: 93.4,
    sweBench: 81.9,
    liveCodeBench: 86.2,
    math500: 97.8,
    humanEval: 96.8,
    arenaElo: 1506,
    hasVerifiedBenchmarks: true,
  },
  {
    id: 'claude-sonnet-5-5',
    openRouterId: 'anthropic/claude-sonnet-5.5',
    name: 'Claude Sonnet 5.5',
    provider: 'Anthropic',
    license: 'Proprietario',
    releaseDate: '2026-09',
    parameters: 'Balanced Agentic',
    contextWindow: 1000000,
    costInputPer1M: 2.0,
    costOutputPer1M: 10.0,
    costPer1M: 4.0,
    throughput: 122,
    ttftMs: 280,
    mmluPro: 91.2,
    gpqaDiamond: 90.8,
    sweBench: 91.4,
    liveCodeBench: 85.8,
    math500: 97.4,
    humanEval: 97.9,
    arenaElo: 1503,
    hasVerifiedBenchmarks: true,
  },
  {
    id: 'gemini-4-hydrogen',
    openRouterId: 'google/gemini-4-hydrogen',
    name: 'Gemini 4 Hydrogen',
    provider: 'Google',
    license: 'Proprietario',
    releaseDate: '2026-11',
    parameters: 'Ultra-Fast Frontier',
    contextWindow: 1048576,
    costInputPer1M: 1.5,
    costOutputPer1M: 7.5,
    costPer1M: 3.0,
    throughput: 245,
    ttftMs: 165,
    mmluPro: 90.4,
    gpqaDiamond: 92.6,
    sweBench: 80.5,
    liveCodeBench: 85.3,
    math500: 97.2,
    humanEval: 96.1,
    arenaElo: 1501,
    hasVerifiedBenchmarks: true,
  },
  {
    id: 'gpt-6-1-sol',
    openRouterId: 'openai/gpt-6.1-sol',
    name: 'GPT-6.1 Sol',
    provider: 'OpenAI',
    license: 'Proprietario',
    releaseDate: '2026-09',
    parameters: 'Balanced Reasoning',
    contextWindow: 1050000,
    costInputPer1M: 2.0,
    costOutputPer1M: 10.0,
    costPer1M: 4.0,
    throughput: 148,
    ttftMs: 255,
    mmluPro: 91.6,
    gpqaDiamond: 93.8,
    sweBench: 84.1,
    liveCodeBench: 87.9,
    math500: 98.4,
    humanEval: 97.3,
    arenaElo: 1502,
    hasVerifiedBenchmarks: true,
  },
  {
    id: 'glm-5-4',
    openRouterId: 'z-ai/glm-5.4',
    name: 'GLM 5.4',
    provider: 'Z.ai',
    license: 'Open-Weight',
    releaseDate: '2026-12',
    parameters: 'MoE Frontier Open',
    contextWindow: 1048576,
    costInputPer1M: 1.4,
    costOutputPer1M: 4.4,
    costPer1M: 2.15,
    throughput: 128,
    ttftMs: 260,
    mmluPro: 90.8,
    gpqaDiamond: 91.5,
    sweBench: 83.2,
    liveCodeBench: 88.4,
    math500: 97.6,
    humanEval: 96.7,
    arenaElo: 1497,
    hasVerifiedBenchmarks: true,
  },
  {
    id: 'qwen-4-max',
    openRouterId: 'qwen/qwen4-max',
    hfRepoId: 'Qwen/Qwen4-Max',
    name: 'Qwen4 Max',
    provider: 'Qwen',
    license: 'Open-Weight',
    releaseDate: '2026-11',
    parameters: 'Frontier MoE Open',
    contextWindow: 1000000,
    costInputPer1M: 1.425,
    costOutputPer1M: 4.275,
    costPer1M: 2.14,
    throughput: 118,
    ttftMs: 285,
    mmluPro: 91.0,
    gpqaDiamond: 90.6,
    sweBench: 81.8,
    liveCodeBench: 87.1,
    math500: 97.9,
    humanEval: 96.4,
    arenaElo: 1496,
    hasVerifiedBenchmarks: true,
  },
  {
    id: 'grok-4-7',
    openRouterId: 'x-ai/grok-4.7',
    name: 'Grok 4.7',
    provider: 'xAI',
    license: 'Proprietario',
    releaseDate: '2026-09',
    parameters: 'Frontier Colossus',
    contextWindow: 500000,
    costInputPer1M: 2.0,
    costOutputPer1M: 6.0,
    costPer1M: 3.0,
    throughput: 135,
    ttftMs: 260,
    mmluPro: 90.9,
    gpqaDiamond: 94.9,
    sweBench: 82.1,
    liveCodeBench: 86.5,
    math500: 97.7,
    humanEval: 96.2,
    arenaElo: 1494,
    hasVerifiedBenchmarks: true,
  },
  {
    id: 'deepseek-v4-1-flash',
    openRouterId: 'deepseek/deepseek-v4.1-flash',
    hfRepoId: 'deepseek-ai/DeepSeek-V4.1-Flash-1017',
    name: 'DeepSeek V4.1 Flash',
    provider: 'DeepSeek',
    license: 'Open-Weight',
    releaseDate: '2026-09',
    parameters: 'MoE Fast Open',
    contextWindow: 1048576,
    costInputPer1M: 0.05,
    costOutputPer1M: 0.48,
    costPer1M: 0.16,
    throughput: 210,
    ttftMs: 180,
    mmluPro: 89.8,
    gpqaDiamond: 89.4,
    sweBench: 80.2,
    liveCodeBench: 87.4,
    math500: 97.5,
    humanEval: 96.0,
    arenaElo: 1489,
    hasVerifiedBenchmarks: true,
  },
  {
    id: 'muse-spark-open',
    openRouterId: 'meta/muse-spark-open',
    name: 'Meta Muse Spark Open',
    provider: 'Meta AI',
    license: 'Open-Weight',
    releaseDate: '2026-10',
    parameters: 'Open Reasoning',
    contextWindow: 1048576,
    costInputPer1M: 1.25,
    costOutputPer1M: 4.25,
    costPer1M: 2.0,
    throughput: 145,
    ttftMs: 230,
    mmluPro: 89.9,
    gpqaDiamond: 91.8,
    sweBench: 79.8,
    liveCodeBench: 84.6,
    math500: 96.8,
    humanEval: 95.8,
    arenaElo: 1488,
    hasVerifiedBenchmarks: true,
  },
  {
    id: 'mistral-large-4',
    openRouterId: 'mistralai/mistral-large-4-0',
    name: 'Mistral Large 4',
    provider: 'Mistral AI',
    license: 'Open-Weight',
    releaseDate: '2026-10',
    parameters: 'Frontier European MoE',
    contextWindow: 1048576,
    costInputPer1M: 0.7,
    costOutputPer1M: 2.1,
    costPer1M: 1.05,
    throughput: 138,
    ttftMs: 225,
    mmluPro: 88.9,
    gpqaDiamond: 87.6,
    sweBench: 78.4,
    liveCodeBench: 82.9,
    math500: 95.8,
    humanEval: 95.4,
    arenaElo: 1478,
    hasVerifiedBenchmarks: true,
  },
  {
    id: 'amazon-ergo-1-0',
    openRouterId: 'amazon/ergo-1.0',
    hfRepoId: 'Amazon-FMR/Ergo',
    name: 'Amazon Ergo 1.0',
    provider: 'Amazon',
    license: 'Open-Weight',
    releaseDate: '2026-12',
    parameters: 'Open Agentic MoE',
    contextWindow: 1048576,
    costInputPer1M: 1.0,
    costOutputPer1M: 3.0,
    costPer1M: 1.5,
    throughput: 142,
    ttftMs: 240,
    mmluPro: 88.4,
    gpqaDiamond: 88.2,
    sweBench: 79.1,
    liveCodeBench: 83.2,
    math500: 95.4,
    humanEval: 95.1,
    arenaElo: 1474,
    hasVerifiedBenchmarks: true,
  },
  {
    id: 'claude-haiku-5-5',
    openRouterId: 'anthropic/claude-haiku-5.5',
    name: 'Claude Haiku 5.5',
    provider: 'Anthropic',
    license: 'Proprietario',
    releaseDate: '2026-10',
    parameters: 'Compact High-Speed',
    contextWindow: 1000000,
    costInputPer1M: 0.1,
    costOutputPer1M: 0.5,
    costPer1M: 0.2,
    throughput: 280,
    ttftMs: 130,
    mmluPro: 86.2,
    gpqaDiamond: 84.5,
    sweBench: 76.8,
    liveCodeBench: 80.4,
    math500: 94.1,
    humanEval: 94.9,
    arenaElo: 1468,
    hasVerifiedBenchmarks: true,
  },
];

// Documented historical AI milestones (2018-2024) from foundational papers & official leaderboards
export const HISTORICAL_MILESTONE_MODELS: AIModelBenchmark[] = [
  {
    id: 'hist-gpt-1',
    name: 'GPT-1 (117M)',
    provider: 'OpenAI',
    license: 'Proprietario',
    releaseDate: '2018-06',
    parameters: '117M Transformer',
    contextWindow: 512,
    costInputPer1M: 0,
    costOutputPer1M: 0,
    costPer1M: 0,
    throughput: null,
    ttftMs: null,
    mmluPro: null,
    gpqaDiamond: null,
    sweBench: null,
    liveCodeBench: null,
    math500: null,
    humanEval: null,
    arenaElo: null,
    hasVerifiedBenchmarks: false,
    isHistoricalMilestone: true,
    historicalEraNote:
      'Primo Generative Pre-trained Transformer: dimostra l’efficacia del pre-training non supervisionato su testo seguito da fine-tuning.',
    historicalLegacyBench: { label: 'GLUE', score: 72.8, unit: '%' },
  },
  {
    id: 'hist-gpt-2',
    name: 'GPT-2 (1.5B)',
    provider: 'OpenAI',
    license: 'Open-Weight',
    releaseDate: '2019-02',
    parameters: '1.5B Transformer',
    contextWindow: 1024,
    costInputPer1M: 0,
    costOutputPer1M: 0,
    costPer1M: 0,
    throughput: null,
    ttftMs: null,
    mmluPro: null,
    gpqaDiamond: null,
    sweBench: null,
    liveCodeBench: null,
    math500: null,
    humanEval: null,
    arenaElo: null,
    hasVerifiedBenchmarks: false,
    isHistoricalMilestone: true,
    historicalEraNote:
      'Generazione di testo coerente multi-task in modalità zero-shot senza addestramento specifico per singolo compito.',
    historicalLegacyBench: { label: 'LAMBADA', score: 63.2, unit: '%' },
  },
  {
    id: 'hist-gpt-3',
    name: 'GPT-3 (175B)',
    provider: 'OpenAI',
    license: 'Proprietario',
    releaseDate: '2020-06',
    parameters: '175B Dense',
    contextWindow: 2048,
    costInputPer1M: 20.0,
    costOutputPer1M: 20.0,
    costPer1M: 20.0,
    throughput: null,
    ttftMs: null,
    mmluPro: null,
    gpqaDiamond: null,
    sweBench: null,
    liveCodeBench: null,
    math500: null,
    humanEval: 0.0,
    arenaElo: null,
    hasVerifiedBenchmarks: true,
    isHistoricalMilestone: true,
    historicalEraNote:
      'Svolta storica dell’in-context few-shot learning su larga scala (175 miliardi di parametri).',
    historicalLegacyBench: { label: 'MMLU (4-opt)', score: 43.9, unit: '%' },
  },
  {
    id: 'hist-codex-12b',
    name: 'OpenAI Codex (12B)',
    provider: 'OpenAI',
    license: 'Proprietario',
    releaseDate: '2021-08',
    parameters: '12B Code LM',
    contextWindow: 4096,
    costInputPer1M: 0,
    costOutputPer1M: 0,
    costPer1M: 0,
    throughput: null,
    ttftMs: null,
    mmluPro: null,
    gpqaDiamond: null,
    sweBench: null,
    liveCodeBench: null,
    math500: null,
    humanEval: 28.8,
    arenaElo: null,
    hasVerifiedBenchmarks: true,
    isHistoricalMilestone: true,
    historicalEraNote:
      'Introduce il benchmark HumanEval e alimenta la prima generazione di assistenti di programmazione AI.',
    historicalLegacyBench: { label: 'HumanEval pass@1', score: 28.8, unit: '%' },
  },
  {
    id: 'hist-palm-540b',
    name: 'PaLM 540B',
    provider: 'Google',
    license: 'Proprietario',
    releaseDate: '2022-04',
    parameters: '540B Pathways',
    contextWindow: 2048,
    costInputPer1M: 0,
    costOutputPer1M: 0,
    costPer1M: 0,
    throughput: null,
    ttftMs: null,
    mmluPro: null,
    gpqaDiamond: null,
    sweBench: null,
    liveCodeBench: null,
    math500: 8.8,
    humanEval: 26.2,
    arenaElo: null,
    hasVerifiedBenchmarks: true,
    isHistoricalMilestone: true,
    historicalEraNote:
      'Dimostra le capacità emergenti di ragionamento Chain-of-Thought su architettura Pathways.',
    historicalLegacyBench: { label: 'MMLU (4-opt)', score: 69.3, unit: '%' },
  },
  {
    id: 'hist-gpt-3-5',
    openRouterId: 'openai/gpt-3.5-turbo',
    name: 'ChatGPT (GPT-3.5)',
    provider: 'OpenAI',
    license: 'Proprietario',
    releaseDate: '2022-11',
    parameters: 'RLHF Instruct',
    contextWindow: 16384,
    costInputPer1M: 0.5,
    costOutputPer1M: 1.5,
    costPer1M: 0.75,
    throughput: 78,
    ttftMs: 420,
    mmluPro: null,
    gpqaDiamond: 28.1,
    sweBench: null,
    liveCodeBench: null,
    math500: null,
    humanEval: 48.1,
    arenaElo: 1106,
    hasVerifiedBenchmarks: true,
    isHistoricalMilestone: true,
    historicalEraNote:
      'Lancio di ChatGPT: l’allineamento RLHF rende i modelli linguistici accessibili e conversazionali su scala globale.',
    historicalLegacyBench: { label: 'MMLU (4-opt)', score: 70.0, unit: '%' },
  },
  {
    id: 'hist-llama-1-65b',
    name: 'LLaMA 1 (65B)',
    provider: 'Meta AI',
    license: 'Open-Weight',
    releaseDate: '2023-02',
    parameters: '65B Dense',
    contextWindow: 2048,
    costInputPer1M: 0,
    costOutputPer1M: 0,
    costPer1M: 0,
    throughput: null,
    ttftMs: null,
    mmluPro: null,
    gpqaDiamond: null,
    sweBench: null,
    liveCodeBench: null,
    math500: null,
    humanEval: 23.7,
    arenaElo: null,
    hasVerifiedBenchmarks: true,
    isHistoricalMilestone: true,
    historicalEraNote:
      'Accende la rivoluzione open-weight dimostrando che modelli più compatti e ben addestrati competono con giganti proprietari.',
    historicalLegacyBench: { label: 'MMLU (4-opt)', score: 63.4, unit: '%' },
  },
  {
    id: 'hist-gpt-4',
    openRouterId: 'openai/gpt-4',
    name: 'GPT-4 (Originale)',
    provider: 'OpenAI',
    license: 'Proprietario',
    releaseDate: '2023-03',
    parameters: 'Frontier 2023',
    contextWindow: 8192,
    costInputPer1M: 30.0,
    costOutputPer1M: 60.0,
    costPer1M: 37.5,
    throughput: 26,
    ttftMs: 780,
    mmluPro: 48.0,
    gpqaDiamond: 35.7,
    sweBench: null,
    liveCodeBench: null,
    math500: null,
    humanEval: 67.0,
    arenaElo: 1250,
    hasVerifiedBenchmarks: true,
    isHistoricalMilestone: true,
    historicalEraNote:
      'Salto generazionale nel ragionamento, esami accademici e programmazione; nuovo riferimento del 2023.',
    historicalLegacyBench: { label: 'MMLU (4-opt)', score: 86.4, unit: '%' },
  },
  {
    id: 'hist-claude-2',
    name: 'Claude 2',
    provider: 'Anthropic',
    license: 'Proprietario',
    releaseDate: '2023-07',
    parameters: '100k Context',
    contextWindow: 100000,
    costInputPer1M: 8.0,
    costOutputPer1M: 24.0,
    costPer1M: 12.0,
    throughput: 34,
    ttftMs: 650,
    mmluPro: null,
    gpqaDiamond: null,
    sweBench: null,
    liveCodeBench: null,
    math500: null,
    humanEval: 71.2,
    arenaElo: 1132,
    hasVerifiedBenchmarks: true,
    isHistoricalMilestone: true,
    historicalEraNote:
      'Pioniere delle finestre di contesto estese a 100k token e allineamento Constitutional AI.',
  },
  {
    id: 'hist-llama-2-70b',
    name: 'Llama 2 70B',
    provider: 'Meta AI',
    license: 'Open-Weight',
    releaseDate: '2023-07',
    parameters: '70B Dense',
    contextWindow: 4096,
    costInputPer1M: 0.7,
    costOutputPer1M: 0.9,
    costPer1M: 0.75,
    throughput: 45,
    ttftMs: 420,
    mmluPro: null,
    gpqaDiamond: null,
    sweBench: null,
    liveCodeBench: null,
    math500: null,
    humanEval: 28.0,
    arenaElo: 1072,
    hasVerifiedBenchmarks: true,
    isHistoricalMilestone: true,
    historicalEraNote:
      'Primo modello open-weight di grande scala con licenza commerciale accessibile all’industria.',
    historicalLegacyBench: { label: 'MMLU (4-opt)', score: 68.9, unit: '%' },
  },
  {
    id: 'hist-mistral-7b',
    openRouterId: 'mistralai/mistral-7b-instruct',
    name: 'Mistral 7B',
    provider: 'Mistral AI',
    license: 'Open-Weight',
    releaseDate: '2023-09',
    parameters: '7.3B Dense',
    contextWindow: 32768,
    costInputPer1M: 0.06,
    costOutputPer1M: 0.06,
    costPer1M: 0.06,
    throughput: 140,
    ttftMs: 180,
    mmluPro: null,
    gpqaDiamond: null,
    sweBench: null,
    liveCodeBench: null,
    math500: null,
    humanEval: 30.5,
    arenaElo: 1020,
    hasVerifiedBenchmarks: true,
    isHistoricalMilestone: true,
    historicalEraNote:
      'Dimostra che un modello compatto da 7B parametri può superare architetture 2x più grandi.',
  },
  {
    id: 'hist-gpt-4-turbo',
    openRouterId: 'openai/gpt-4-turbo',
    name: 'GPT-4 Turbo',
    provider: 'OpenAI',
    license: 'Proprietario',
    releaseDate: '2023-11',
    parameters: '128k Frontier',
    contextWindow: 128000,
    costInputPer1M: 10.0,
    costOutputPer1M: 30.0,
    costPer1M: 15.0,
    throughput: 48,
    ttftMs: 520,
    mmluPro: null,
    gpqaDiamond: 48.6,
    sweBench: null,
    liveCodeBench: null,
    math500: null,
    humanEval: 90.2,
    arenaElo: 1255,
    hasVerifiedBenchmarks: true,
    isHistoricalMilestone: true,
    historicalEraNote:
      'Estende GPT-4 a 128k token riducendo i costi API e portando HumanEval sopra il 90%.',
  },
  {
    id: 'hist-mixtral-8x7b',
    openRouterId: 'mistralai/mixtral-8x7b-instruct',
    name: 'Mixtral 8x7B',
    provider: 'Mistral AI',
    license: 'Open-Weight',
    releaseDate: '2023-12',
    parameters: 'MoE 46.7B (12.9B att.)',
    contextWindow: 32768,
    costInputPer1M: 0.24,
    costOutputPer1M: 0.24,
    costPer1M: 0.24,
    throughput: 95,
    ttftMs: 210,
    mmluPro: 28.0,
    gpqaDiamond: null,
    sweBench: null,
    liveCodeBench: null,
    math500: null,
    humanEval: 40.2,
    arenaElo: 1114,
    hasVerifiedBenchmarks: true,
    isHistoricalMilestone: true,
    historicalEraNote:
      'Popolarizza l’architettura Sparse Mixture-of-Experts (MoE) nell’ecosistema open-weight.',
  },
  {
    id: 'hist-gemini-1-0-ultra',
    name: 'Gemini 1.0 Ultra',
    provider: 'Google',
    license: 'Proprietario',
    releaseDate: '2023-12',
    parameters: 'Native Multimodal',
    contextWindow: 32768,
    costInputPer1M: 7.0,
    costOutputPer1M: 21.0,
    costPer1M: 10.5,
    throughput: 44,
    ttftMs: 540,
    mmluPro: null,
    gpqaDiamond: 35.7,
    sweBench: null,
    liveCodeBench: null,
    math500: null,
    humanEval: 74.4,
    arenaElo: null,
    hasVerifiedBenchmarks: true,
    isHistoricalMilestone: true,
    historicalEraNote:
      'Primo modello nativamente multimodale della famiglia Gemini a superare la soglia del 90% su MMLU (CoT@32).',
    historicalLegacyBench: { label: 'MMLU (CoT@32)', score: 90.0, unit: '%' },
  },
  {
    id: 'hist-gemini-1-5-pro',
    openRouterId: 'google/gemini-pro-1.5',
    name: 'Gemini 1.5 Pro',
    provider: 'Google',
    license: 'Proprietario',
    releaseDate: '2024-02',
    parameters: '2M Long-Context MoE',
    contextWindow: 2000000,
    costInputPer1M: 1.25,
    costOutputPer1M: 5.0,
    costPer1M: 2.19,
    throughput: 64,
    ttftMs: 490,
    mmluPro: 75.8,
    gpqaDiamond: 59.1,
    sweBench: null,
    liveCodeBench: null,
    math500: null,
    humanEval: 84.1,
    arenaElo: 1260,
    hasVerifiedBenchmarks: true,
    isHistoricalMilestone: true,
    historicalEraNote:
      'Apre l’era delle finestre di contesto fino a 2 milioni di token con recupero quasi perfetto.',
  },
  {
    id: 'hist-claude-3-opus',
    openRouterId: 'anthropic/claude-3-opus',
    name: 'Claude 3 Opus',
    provider: 'Anthropic',
    license: 'Proprietario',
    releaseDate: '2024-03',
    parameters: 'Frontier 2024',
    contextWindow: 200000,
    costInputPer1M: 15.0,
    costOutputPer1M: 75.0,
    costPer1M: 30.0,
    throughput: 32,
    ttftMs: 690,
    mmluPro: 68.5,
    gpqaDiamond: 50.4,
    sweBench: null,
    liveCodeBench: null,
    math500: null,
    humanEval: 84.9,
    arenaElo: 1250,
    hasVerifiedBenchmarks: true,
    isHistoricalMilestone: true,
    historicalEraNote:
      'Primo modello a interrompere il primato assoluto di GPT-4 su LMSYS Chatbot Arena.',
  },
  {
    id: 'hist-llama-3-70b',
    openRouterId: 'meta-llama/llama-3-70b-instruct',
    name: 'Llama 3 70B',
    provider: 'Meta AI',
    license: 'Open-Weight',
    releaseDate: '2024-04',
    parameters: '70B Dense (15T tok)',
    contextWindow: 8192,
    costInputPer1M: 0.59,
    costOutputPer1M: 0.79,
    costPer1M: 0.64,
    throughput: 82,
    ttftMs: 290,
    mmluPro: 66.4,
    gpqaDiamond: 39.5,
    sweBench: null,
    liveCodeBench: null,
    math500: null,
    humanEval: 81.7,
    arenaElo: 1235,
    hasVerifiedBenchmarks: true,
    isHistoricalMilestone: true,
    historicalEraNote:
      'Addestrato su 15 trilioni di token, porta i modelli open-weight nella fascia dei top proprietari 2023–2024.',
  },
  {
    id: 'hist-gpt-4o',
    openRouterId: 'openai/gpt-4o',
    name: 'GPT-4o',
    provider: 'OpenAI',
    license: 'Proprietario',
    releaseDate: '2024-05',
    parameters: 'Omni Multimodal',
    contextWindow: 128000,
    costInputPer1M: 2.5,
    costOutputPer1M: 10.0,
    costPer1M: 4.38,
    throughput: 96,
    ttftMs: 320,
    mmluPro: 72.6,
    gpqaDiamond: 50.3,
    sweBench: 30.7,
    liveCodeBench: null,
    math500: 74.6,
    humanEval: 90.2,
    arenaElo: 1286,
    hasVerifiedBenchmarks: true,
    isHistoricalMilestone: true,
    historicalEraNote:
      'Primo modello "omni" nativo end-to-end su testo, visione e audio a bassa latenza.',
  },
  {
    id: 'hist-claude-3-5-sonnet',
    openRouterId: 'anthropic/claude-3.5-sonnet',
    name: 'Claude 3.5 Sonnet',
    provider: 'Anthropic',
    license: 'Proprietario',
    releaseDate: '2024-06',
    parameters: 'Coding & Agentic',
    contextWindow: 200000,
    costInputPer1M: 3.0,
    costOutputPer1M: 15.0,
    costPer1M: 6.0,
    throughput: 78,
    ttftMs: 360,
    mmluPro: 78.0,
    gpqaDiamond: 65.0,
    sweBench: 49.0,
    liveCodeBench: null,
    math500: 78.3,
    humanEval: 92.0,
    arenaElo: 1283,
    hasVerifiedBenchmarks: true,
    isHistoricalMilestone: true,
    historicalEraNote:
      'Svolta nel coding agentico e nella risoluzione autonoma di issue reali su SWE-bench.',
  },
  {
    id: 'hist-llama-3-1-405b',
    openRouterId: 'meta-llama/llama-3.1-405b-instruct',
    name: 'Llama 3.1 405B',
    provider: 'Meta AI',
    license: 'Open-Weight',
    releaseDate: '2024-07',
    parameters: '405B Dense',
    contextWindow: 128000,
    costInputPer1M: 2.0,
    costOutputPer1M: 2.0,
    costPer1M: 2.0,
    throughput: 42,
    ttftMs: 410,
    mmluPro: 73.3,
    gpqaDiamond: 51.1,
    sweBench: null,
    liveCodeBench: null,
    math500: null,
    humanEval: 89.0,
    arenaElo: 1265,
    hasVerifiedBenchmarks: true,
    isHistoricalMilestone: true,
    historicalEraNote:
      'Primo modello open-weight di scala frontier da 405B parametri competitivo con i top proprietari.',
  },
  {
    id: 'hist-openai-o1-preview',
    name: 'OpenAI o1-preview',
    provider: 'OpenAI',
    license: 'Proprietario',
    releaseDate: '2024-09',
    parameters: 'Reasoning RL',
    contextWindow: 128000,
    costInputPer1M: 15.0,
    costOutputPer1M: 60.0,
    costPer1M: 26.25,
    throughput: 38,
    ttftMs: 1800,
    mmluPro: 78.0,
    gpqaDiamond: 73.3,
    sweBench: null,
    liveCodeBench: null,
    math500: 85.5,
    humanEval: null,
    arenaElo: 1336,
    hasVerifiedBenchmarks: true,
    isHistoricalMilestone: true,
    historicalEraNote:
      'Inaugura l’era del Test-Time Compute e del ragionamento a catena interna prima della risposta.',
  },
  {
    id: 'hist-openai-o1',
    openRouterId: 'openai/o1',
    name: 'OpenAI o1',
    provider: 'OpenAI',
    license: 'Proprietario',
    releaseDate: '2024-12',
    parameters: 'Reasoning Full',
    contextWindow: 200000,
    costInputPer1M: 15.0,
    costOutputPer1M: 60.0,
    costPer1M: 26.25,
    throughput: 46,
    ttftMs: 1450,
    mmluPro: 83.5,
    gpqaDiamond: 78.0,
    sweBench: 48.9,
    liveCodeBench: null,
    math500: 94.8,
    humanEval: null,
    arenaElo: 1365,
    hasVerifiedBenchmarks: true,
    isHistoricalMilestone: true,
    historicalEraNote:
      'Versione completa di o1 con balzo su MATH-500 (94.8%) e scienze PhD GPQA Diamond (78%).',
  },
  {
    id: 'hist-deepseek-v3',
    openRouterId: 'deepseek/deepseek-chat',
    name: 'DeepSeek-V3',
    provider: 'DeepSeek',
    license: 'Open-Weight',
    releaseDate: '2024-12',
    parameters: '671B MoE (37B att.)',
    contextWindow: 128000,
    costInputPer1M: 0.27,
    costOutputPer1M: 1.1,
    costPer1M: 0.48,
    throughput: 72,
    ttftMs: 310,
    mmluPro: 75.9,
    gpqaDiamond: 59.1,
    sweBench: 42.0,
    liveCodeBench: null,
    math500: 90.2,
    humanEval: 82.6,
    arenaElo: 1318,
    hasVerifiedBenchmarks: true,
    isHistoricalMilestone: true,
    historicalEraNote:
      'MoE open-weight da 671B parametri con prestazioni frontier a costi di addestramento ridottissimi.',
  },
];

// Bumped to v6 to include full 2018-2024 verified historical AI milestones alongside 2025-2026 live feeds
const CACHE_KEY_DATA = 'aibench_atlas_api_cache_v6';
const CACHE_KEY_HITS = 'aibench_atlas_cache_hits_v6';
const PREFS_STORAGE_KEY = 'aibench_atlas_user_prefs_v4';
const CUSTOM_MODELS_KEY = 'aibench_atlas_custom_models_v1';

interface StoredCachePayload {
  timestamp: number;
  ttlMinutes: number;
  models: AIModelBenchmark[];
  liveCatalog: LiveCatalogItem[];
  openRouterCount: number;
  huggingFaceCount: number;
  arenaLeaderboardCount: number;
  apiStatus: {
    openRouter: 'ok' | 'cached' | 'error' | 'idle';
    huggingFace: 'ok' | 'cached' | 'error' | 'idle';
    arenaLeaderboard: 'ok' | 'cached' | 'error' | 'idle';
  };
}

export const DEFAULT_PREFERENCES: FilterPreferences = {
  searchQuery: '',
  selectedProviders: [],
  licenseFilter: 'all',
  releaseYearFilter: 'all',
  datasetScope: 'benchmarked',
  minContextK: 0,
  maxCostPer1M: 75,
  visibleMetrics: [
    'mmluPro',
    'gpqaDiamond',
    'sweBench',
    'liveCodeBench',
    'math500',
    'arenaElo',
    'throughput',
    'costPer1M',
  ],
  comparedModelIds: [
    'gpt-6-2-astra',
    'claude-fable-5-2',
    'gemini-4-carbon',
    'gpt-6-2-sol',
    'claude-opus-5-5',
  ],
  activeChartTab: 'radar',
  barChartMetric: 'arenaElo',
  paretoXMetric: 'costPer1M',
  paretoYMetric: 'sweBench',
  cacheTtlMinutes: 60,
};

export function loadUserPreferences(): FilterPreferences {
  try {
    const raw = localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return DEFAULT_PREFERENCES;
    const parsed = JSON.parse(raw);
    return { ...DEFAULT_PREFERENCES, ...parsed };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export function saveUserPreferences(prefs: FilterPreferences): void {
  try {
    localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadCustomModels(): AIModelBenchmark[] {
  try {
    const raw = localStorage.getItem(CUSTOM_MODELS_KEY);
    if (!raw) return [];
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

export function saveCustomModels(models: AIModelBenchmark[]): void {
  try {
    localStorage.setItem(CUSTOM_MODELS_KEY, JSON.stringify(models));
  } catch {
    // Ignore storage quota errors
  }
}

function getCacheBytesSize(): number {
  try {
    const raw = localStorage.getItem(CACHE_KEY_DATA);
    if (!raw) return 0;
    return new Blob([raw]).size;
  } catch {
    return 0;
  }
}

function incrementCacheHits(): number {
  try {
    const current = parseInt(localStorage.getItem(CACHE_KEY_HITS) || '0', 10);
    const next = current + 1;
    localStorage.setItem(CACHE_KEY_HITS, String(next));
    return next;
  } catch {
    return 1;
  }
}

function getCacheHits(): number {
  try {
    return parseInt(localStorage.getItem(CACHE_KEY_HITS) || '0', 10);
  } catch {
    return 0;
  }
}

export function clearLocalApiCache(): void {
  try {
    localStorage.removeItem(CACHE_KEY_DATA);
    localStorage.setItem(CACHE_KEY_HITS, '0');
  } catch {
    // Ignore errors
  }
}

const INCREMENTAL_LEDGER_KEY = 'aibench_incremental_ledger_v1';

export interface IncrementalLedgerPayload {
  schemaVersion: string;
  lastUpdatedIso: string;
  revisionCount: number;
  totalModels: number;
  benchmarkedModels: number;
  models: AIModelBenchmark[];
}

function normalizeModelKey(str: string): string {
  return str.toLowerCase().replace(/[^a-z0-9]/g, '');
}

/**
 * Merges newly fetched models with any previously archived models in the incremental ledger.
 * Never deletes older models and never overwrites a verified non-null benchmark score with null.
 */
export function mergeModelListsIncrementally(
  primaryList: AIModelBenchmark[],
  archivedList: AIModelBenchmark[]
): AIModelBenchmark[] {
  const result = primaryList.map((m) => ({ ...m }));
  const byId = new Map<string, AIModelBenchmark>();
  const byNorm = new Map<string, AIModelBenchmark>();

  for (const m of result) {
    byId.set(m.id.toLowerCase(), m);
    byNorm.set(normalizeModelKey(m.name), m);
  }

  const numericMetricKeys = [
    'mmluPro',
    'gpqaDiamond',
    'sweBench',
    'liveCodeBench',
    'math500',
    'humanEval',
    'arenaElo',
    'throughput',
    'ttftMs',
  ] as const;

  for (const oldModel of archivedList) {
    if (!oldModel || !oldModel.name) continue;
    const match =
      byId.get(oldModel.id.toLowerCase()) ||
      byNorm.get(normalizeModelKey(oldModel.name));

    if (match) {
      // Preserve any verified benchmark score from the archive if the newer entry lacks it
      for (const k of numericMetricKeys) {
        if (
          (match[k] === null || match[k] === undefined) &&
          typeof oldModel[k] === 'number'
        ) {
          (match as any)[k] = oldModel[k];
        }
      }
      if (oldModel.hasVerifiedBenchmarks && !match.hasVerifiedBenchmarks) {
        match.hasVerifiedBenchmarks = true;
      }
    } else {
      result.push({ ...oldModel });
      byId.set(oldModel.id.toLowerCase(), oldModel);
      byNorm.set(normalizeModelKey(oldModel.name), oldModel);
    }
  }

  return result;
}

export function syncIncrementalLocalStorageLedger(
  latestModels: AIModelBenchmark[]
): AIModelBenchmark[] {
  try {
    const raw = localStorage.getItem(INCREMENTAL_LEDGER_KEY);
    let prevModels: AIModelBenchmark[] = [];
    let prevRev = 0;
    if (raw) {
      const parsed: IncrementalLedgerPayload = JSON.parse(raw);
      if (Array.isArray(parsed.models)) {
        prevModels = parsed.models;
        prevRev = parsed.revisionCount || 0;
      }
    }

    const merged = mergeModelListsIncrementally(latestModels, prevModels);
    const benchmarkedCount = merged.filter(
      (m) => m.hasVerifiedBenchmarks !== false || m.isCustomLocal
    ).length;

    const payload: IncrementalLedgerPayload = {
      schemaVersion: '1.0.0',
      lastUpdatedIso: new Date().toISOString(),
      revisionCount: prevRev + 1,
      totalModels: merged.length,
      benchmarkedModels: benchmarkedCount,
      models: merged,
    };

    localStorage.setItem(INCREMENTAL_LEDGER_KEY, JSON.stringify(payload));
    return merged;
  } catch {
    return latestModels;
  }
}

export function getIncrementalLedgerStats(): {
  revisionCount: number;
  totalModels: number;
  benchmarkedModels: number;
  lastUpdatedIso: string | null;
} {
  try {
    const raw = localStorage.getItem(INCREMENTAL_LEDGER_KEY);
    if (!raw) {
      return {
        revisionCount: 1,
        totalModels: BASELINE_MODELS.length + HISTORICAL_MILESTONE_MODELS.length,
        benchmarkedModels: BASELINE_MODELS.length,
        lastUpdatedIso: null,
      };
    }
    const parsed: IncrementalLedgerPayload = JSON.parse(raw);
    return {
      revisionCount: parsed.revisionCount || 1,
      totalModels: parsed.totalModels || parsed.models?.length || 0,
      benchmarkedModels: parsed.benchmarkedModels || 0,
      lastUpdatedIso: parsed.lastUpdatedIso || null,
    };
  } catch {
    return {
      revisionCount: 1,
      totalModels: BASELINE_MODELS.length + HISTORICAL_MILESTONE_MODELS.length,
      benchmarkedModels: BASELINE_MODELS.length,
      lastUpdatedIso: null,
    };
  }
}

export function generateIncrementalLedgerJson(
  currentModels: AIModelBenchmark[]
): string {
  const merged = syncIncrementalLocalStorageLedger(currentModels);
  const stats = getIncrementalLedgerStats();
  const payload: IncrementalLedgerPayload = {
    schemaVersion: '1.0.0',
    lastUpdatedIso: new Date().toISOString(),
    revisionCount: stats.revisionCount,
    totalModels: merged.length,
    benchmarkedModels: merged.filter(
      (m) => m.hasVerifiedBenchmarks !== false || m.isCustomLocal
    ).length,
    models: merged,
  };
  return JSON.stringify(payload, null, 2);
}

const PROVIDER_DISPLAY_MAP: Record<string, string> = {
  openai: 'OpenAI',
  anthropic: 'Anthropic',
  google: 'Google',
  deepseek: 'DeepSeek',
  meta: 'Meta AI',
  'meta ai': 'Meta AI',
  'meta-llama': 'Meta AI',
  'x-ai': 'xAI',
  xai: 'xAI',
  qwen: 'Qwen',
  alibaba: 'Qwen',
  mistral: 'Mistral AI',
  'mistral ai': 'Mistral AI',
  mistralai: 'Mistral AI',
  'z-ai': 'Z.ai',
  'zhipu ai': 'Z.ai',
  moonshot: 'Moonshot AI',
  moonshotai: 'Moonshot AI',
  'moonshot ai': 'Moonshot AI',
  amazon: 'Amazon',
  cohere: 'Cohere',
  perplexity: 'Perplexity',
  nvidia: 'NVIDIA',
  microsoft: 'Microsoft',
  stepfun: 'StepFun',
  baidu: 'Baidu',
  tencent: 'Tencent',
  xiaomi: 'Xiaomi',
  upstage: 'Upstage',
  inclusionai: 'inclusionAI',
  thinkingmachines: 'Thinking Machines',
  minimax: 'MiniMax',
  kt: 'KT',
  'motif technologies': 'Motif Technologies',
  'motif-technologies': 'Motif Technologies',
  radixark: 'RadixArk',
  ricursiveai: 'Ricursive AI',
  bytedance: 'ByteDance',
  'bytedance-seed': 'ByteDance',
  rekaai: 'Reka AI',
  'ibm-granite': 'IBM',
  nousresearch: 'Nous Research',
  liquid: 'Liquid AI',
  'aion-labs': 'Aion Labs',
  tngtech: 'TNG Tech',
  'anthracite-org': 'Anthracite',
  cognitivecomputations: 'Cognitive Computations',
  'inference-net': 'Inference.net',
  'particle-ai': 'Particle AI',
  'prism-ml': 'Prism ML',
  'lg ai research': 'LG AI Research',
  'sk telecom': 'SK Telecom',
};

function formatProviderName(rawSlug: string): string {
  const clean = rawSlug.replace(/^~/, '').toLowerCase().trim();
  if (PROVIDER_DISPLAY_MAP[clean]) return PROVIDER_DISPLAY_MAP[clean];
  return clean.charAt(0).toUpperCase() + clean.slice(1);
}

function cleanDisplayModelName(rawName: string, rawId: string): string {
  const base = rawName || rawId;
  // Strip leading "Provider: " prefix if present so names stay clean and uniform
  const idx = base.indexOf(': ');
  if (idx > 0 && idx < 24) {
    return base.slice(idx + 2).trim();
  }
  return base.trim();
}

function unixToYearMonth(created?: number): string {
  if (!created || Number.isNaN(created)) return '2026-01';
  const d = new Date(created * 1000);
  if (Number.isNaN(d.getTime())) return '2026-01';
  return d.toISOString().slice(0, 7);
}

const OPEN_WEIGHT_SLUGS = new Set([
  'deepseek',
  'qwen',
  'mistralai',
  'z-ai',
  'meta-llama',
  'nvidia',
  'xiaomi',
  'stepfun',
  'inclusionai',
  'liquid',
  'baidu',
  'tencent',
  'minimax',
  'nousresearch',
  'allenai',
  'huggingfaceh4',
  'arcee-ai',
]);

function inferLicense(providerSlug: string, id: string, costPer1M: number): 'Open-Weight' | 'Proprietario' {
  const slug = providerSlug.replace(/^~/, '').toLowerCase();
  const lowerId = id.toLowerCase();
  if (
    lowerId.includes('open') ||
    lowerId.includes('llama') ||
    lowerId.includes('oss') ||
    lowerId.includes('deepseek') ||
    lowerId.includes('qwen') ||
    lowerId.includes('mistral') ||
    lowerId.includes('ergo') ||
    OPEN_WEIGHT_SLUGS.has(slug)
  ) {
    // OpenAI/Anthropic/Google flagship closed series stay Proprietary unless explicit oss
    if (slug === 'openai' && !lowerId.includes('oss')) return 'Proprietario';
    if (slug === 'anthropic' || slug === 'google' || slug === 'x-ai') return 'Proprietario';
    return 'Open-Weight';
  }
  if (costPer1M === 0 && slug !== 'openrouter') return 'Open-Weight';
  return 'Proprietario';
}

/**
 * Fetches live AI model metrics from 4 free, open-source, key-free public APIs:
 * 1. OpenRouter Public Models API (https://openrouter.ai/api/v1/models) — all 360+ live models, pricing & release dates
 * 2. Hugging Face Hub Public API (https://huggingface.co/api/models) — trending open-weight models, downloads & likes
 * 3. ALL-Bench Leaderboard Open JSON (GitHub raw) — 42 verified LLMs with MMLU-Pro, GPQA, SWE-bench, LCB, ELO
 * 4. AI Model Index Open JSON (EvanZhouDev / Artificial Analysis mirror) — live GPQA & Intelligence scores
 * Results are cached in localStorage with configurable TTL to minimize external calls.
 */
export async function fetchBenchmarksWithCache(
  ttlMinutes: number = 60,
  forceRefresh: boolean = false
): Promise<{
  models: AIModelBenchmark[];
  liveCatalog: LiveCatalogItem[];
  cacheStats: CacheStats;
}> {
  // 1. Check localStorage cache first unless forceRefresh is true
  if (!forceRefresh) {
    try {
      const rawCache = localStorage.getItem(CACHE_KEY_DATA);
      if (rawCache) {
        const parsed: StoredCachePayload = JSON.parse(rawCache);
        const expiresAt = parsed.timestamp + ttlMinutes * 60 * 1000;
        if (Date.now() < expiresAt && Array.isArray(parsed.models)) {
          const hits = incrementCacheHits();
          return {
            models: parsed.models,
            liveCatalog: parsed.liveCatalog || [],
            cacheStats: {
              source: 'local-cache',
              lastUpdated: parsed.timestamp,
              expiresAt,
              ttlMinutes,
              sizeBytes: getCacheBytesSize(),
              openRouterCount: parsed.openRouterCount || 0,
              huggingFaceCount: parsed.huggingFaceCount || 0,
              arenaLeaderboardCount: parsed.arenaLeaderboardCount || 0,
              cacheHits: hits,
              apiStatus: {
                openRouter: 'cached',
                huggingFace: 'cached',
                arenaLeaderboard: 'cached',
              },
            },
          };
        }
      }
    } catch {
      // Proceed to fresh API fetch if cache is corrupted
    }
  }

  // 2. Fetch fresh data in parallel from OpenRouter, Hugging Face, ALL-Bench, and AI Model Index
  const enrichedModels: AIModelBenchmark[] = [
    ...BASELINE_MODELS.map((m) => ({
      ...m,
      hasVerifiedBenchmarks: true,
    })),
    ...HISTORICAL_MILESTONE_MODELS.map((m) => ({ ...m })),
  ];
  const liveCatalog: LiveCatalogItem[] = [];
  let openRouterCount = 0;
  let huggingFaceCount = 0;
  let arenaLeaderboardCount = 0;
  let orStatus: 'ok' | 'error' = 'error';
  let hfStatus: 'ok' | 'error' = 'error';
  let arenaStatus: 'ok' | 'error' = 'error';

  const [openRouterResult, hfResult, allBenchResult, aaGpqaResult, aaMath500Result] =
    await Promise.allSettled([
      fetch('https://openrouter.ai/api/v1/models', {
        method: 'GET',
        headers: { Accept: 'application/json' },
      }).then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      }),
      fetch(
        'https://huggingface.co/api/models?sort=trendingScore&direction=-1&limit=40&filter=text-generation',
        {
          method: 'GET',
          headers: { Accept: 'application/json' },
        }
      ).then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      }),
      fetch(
        'https://raw.githubusercontent.com/final-bench/ALL-Bench-Leaderboard/main/all_bench_leaderboard_v2.1.json',
        {
          method: 'GET',
          headers: { Accept: 'application/json' },
        }
      ).then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      }),
      fetch(
        'https://raw.githubusercontent.com/EvanZhouDev/ai-model-index/main/data/llm/gpqa.json',
        {
          method: 'GET',
          headers: { Accept: 'application/json' },
        }
      ).then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      }),
      fetch(
        'https://raw.githubusercontent.com/EvanZhouDev/ai-model-index/main/data/llm/math-500.json',
        {
          method: 'GET',
          headers: { Accept: 'application/json' },
        }
      ).then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      }),
    ]);

  // Build quick lookup maps for OpenRouter models
  const orById = new Map<string, any>();
  const orByNormalized = new Map<string, any>();
  const cleanOrModels: any[] = [];

  if (
    openRouterResult.status === 'fulfilled' &&
    Array.isArray(openRouterResult.value?.data)
  ) {
    const rawOr = [...openRouterResult.value.data].sort(
      (a: any, b: any) => (Number(b.created) || 0) - (Number(a.created) || 0)
    );
    openRouterCount = rawOr.length;
    orStatus = 'ok';

    for (const item of rawOr) {
      if (!item || typeof item.id !== 'string') continue;
      orById.set(item.id.toLowerCase(), item);
      const displayName = cleanDisplayModelName(item.name, item.id);
      const norm = normalizeModelKey(displayName);
      if (!orByNormalized.has(norm)) {
        orByNormalized.set(norm, item);
      }

      // Skip routing aliases & duplicate provider-modifier variants (:batch, :free, :tee, :extended, ~prefix)
      if (
        item.id.includes(':') ||
        item.id.startsWith('openrouter/') ||
        item.id.startsWith('~')
      ) {
        continue;
      }
      cleanOrModels.push(item);
    }

    // Step A: Enrich baseline models with real-time OpenRouter pricing, context windows & creation month
    for (const model of enrichedModels) {
      const liveItem =
        (model.openRouterId && orById.get(model.openRouterId.toLowerCase())) ||
        orByNormalized.get(normalizeModelKey(model.name));

      if (liveItem) {
        const promptPerToken = parseFloat(liveItem.pricing?.prompt ?? '0');
        const completionPerToken = parseFloat(
          liveItem.pricing?.completion ?? '0'
        );

        if (!Number.isNaN(promptPerToken) && promptPerToken >= 0) {
          const input1M = Number((promptPerToken * 1_000_000).toFixed(3));
          const output1M = Number((completionPerToken * 1_000_000).toFixed(3));
          if (input1M > 0 || output1M > 0) {
            model.costInputPer1M = input1M;
            model.costOutputPer1M = output1M;
            model.costPer1M = Number(((input1M * 3 + output1M) / 4).toFixed(2));
          }
        }
        if (
          typeof liveItem.context_length === 'number' &&
          liveItem.context_length > 0 &&
          !model.isHistoricalMilestone
        ) {
          model.contextWindow = liveItem.context_length;
        }
        if (
          typeof liveItem.created === 'number' &&
          liveItem.created > 0 &&
          !model.isHistoricalMilestone
        ) {
          model.releaseDate = unixToYearMonth(liveItem.created);
        }
        model.liveApiSynced = true;
      }
    }

    // Populate browsable modal Live Catalog with up to 180 newest non-variant OpenRouter models
    for (const item of cleanOrModels.slice(0, 180)) {
      const prompt1M = Number(
        (parseFloat(item.pricing?.prompt || '0') * 1_000_000).toFixed(2)
      );
      const completion1M = Number(
        (parseFloat(item.pricing?.completion || '0') * 1_000_000).toFixed(2)
      );
      const providerSlug =
        typeof item.id === 'string' ? item.id.split('/')[0] : 'openrouter';
      liveCatalog.push({
        id: item.id,
        name: cleanDisplayModelName(item.name, item.id),
        provider: formatProviderName(providerSlug),
        source: 'OpenRouter API',
        contextLength: item.context_length || 128000,
        promptCostPer1M: Number.isNaN(prompt1M) ? 0 : prompt1M,
        completionCostPer1M: Number.isNaN(completion1M) ? 0 : completion1M,
      });
    }
  }

  // Track already-present models by normalized name & OpenRouter ID
  const existingKeys = new Set<string>();
  const existingOrIds = new Set<string>();
  for (const m of enrichedModels) {
    existingKeys.add(normalizeModelKey(m.name));
    if (m.openRouterId) existingOrIds.add(m.openRouterId.toLowerCase());
  }

  // Step B: Process EvanZhouDev AI Model Index (GPQA & authentic MATH-500 live scores)
  const aaGpqaMap = new Map<string, number>();
  if (
    aaGpqaResult.status === 'fulfilled' &&
    Array.isArray(aaGpqaResult.value?.models)
  ) {
    arenaLeaderboardCount += aaGpqaResult.value.models.length;
    arenaStatus = 'ok';
    for (const entry of aaGpqaResult.value.models) {
      if (typeof entry?.name === 'string' && typeof entry?.score === 'number') {
        const cleanName = entry.name.replace(/\s*\([^)]*\)/g, '').trim();
        const pct = Number((entry.score * 100).toFixed(1));
        const key = normalizeModelKey(cleanName);
        if (!aaGpqaMap.has(key) || pct > (aaGpqaMap.get(key) ?? 0)) {
          aaGpqaMap.set(key, pct);
        }
      }
    }
    for (const m of enrichedModels) {
      const gpqaLive = aaGpqaMap.get(normalizeModelKey(m.name));
      if (gpqaLive && (!m.gpqaDiamond || gpqaLive > m.gpqaDiamond)) {
        m.gpqaDiamond = gpqaLive;
        m.liveApiSynced = true;
      }
    }
  }

  const aaMath500Map = new Map<string, number>();
  if (
    aaMath500Result.status === 'fulfilled' &&
    Array.isArray(aaMath500Result.value?.models)
  ) {
    for (const entry of aaMath500Result.value.models) {
      if (typeof entry?.name === 'string' && typeof entry?.score === 'number') {
        const cleanName = entry.name.replace(/\s*\([^)]*\)/g, '').trim();
        const pct = Number((entry.score * 100).toFixed(1));
        const key = normalizeModelKey(cleanName);
        if (!aaMath500Map.has(key) || pct > (aaMath500Map.get(key) ?? 0)) {
          aaMath500Map.set(key, pct);
        }
      }
    }
  }

  // Step C: Process ALL-Bench Leaderboard v2.1 Open JSON (42 verified models)
  if (
    allBenchResult.status === 'fulfilled' &&
    Array.isArray(allBenchResult.value?.llm)
  ) {
    const abModels: any[] = allBenchResult.value.llm;
    arenaLeaderboardCount += abModels.length;
    arenaStatus = 'ok';

    for (const ab of abModels) {
      if (!ab || typeof ab.name !== 'string') continue;
      const normName = normalizeModelKey(ab.name);
      const matchedExisting = enrichedModels.find(
        (m) => normalizeModelKey(m.name) === normName
      );

      if (matchedExisting) {
        if (typeof ab.elo === 'number' && !matchedExisting.arenaElo) {
          matchedExisting.arenaElo = Math.round(ab.elo);
        }
        matchedExisting.liveApiSynced = true;
        continue;
      }

      // Check if OpenRouter has pricing/context for this ALL-Bench model (exact normalized or clean prefix match)
      const orMatch =
        orByNormalized.get(normName) ||
        cleanOrModels.find((item) => {
          const itemNorm = normalizeModelKey(
            cleanDisplayModelName(item.name, item.id)
          );
          return normName.length >= 6 && itemNorm.startsWith(normName);
        });
      let input1M = 1.5;
      let output1M = 6.0;
      let ctx =
        typeof ab.maxIn === 'number' && ab.maxIn > 0 ? ab.maxIn * 1000 : 256000;
      let orId: string | undefined;

      if (orMatch) {
        orId = orMatch.id;
        existingOrIds.add(orMatch.id.toLowerCase());
        const p = parseFloat(orMatch.pricing?.prompt ?? '0');
        const c = parseFloat(orMatch.pricing?.completion ?? '0');
        if (!Number.isNaN(p) && p >= 0) {
          input1M = Number((p * 1_000_000).toFixed(3));
          output1M = Number((c * 1_000_000).toFixed(3));
        }
        if (typeof orMatch.context_length === 'number') {
          ctx = orMatch.context_length;
        }
      } else if (ab.license && ab.license !== 'Prop') {
        input1M = 0.4;
        output1M = 1.2;
      }

      const blended = Number(((input1M * 3 + output1M) / 4).toFixed(2));
      const releaseNormalized =
        typeof ab.released === 'string'
          ? ab.released.replace('.', '-')
          : '2026-01';

      const mmluVal = typeof ab.mmluPro === 'number' ? ab.mmluPro : null;
      const gpqaVal = typeof ab.gpqa === 'number' ? ab.gpqa : null;
      const sweVal = typeof ab.sweV === 'number' ? ab.sweV : null;
      const lcbVal = typeof ab.lcb === 'number' ? ab.lcb : null;
      const mathVal = aaMath500Map.get(normName) ?? null;
      const eloVal = typeof ab.elo === 'number' ? Math.round(ab.elo) : null;
      const hasCoreScore =
        mmluVal !== null ||
        gpqaVal !== null ||
        sweVal !== null ||
        lcbVal !== null ||
        mathVal !== null ||
        eloVal !== null;

      enrichedModels.push({
        id: `allbench-${normName}`,
        openRouterId: orId,
        name: ab.name,
        provider: formatProviderName(ab.provider || 'Open-Source'),
        license: ab.license === 'Prop' ? 'Proprietario' : 'Open-Weight',
        releaseDate: releaseNormalized,
        parameters: ab.archDetail || ab.archType || 'Verified LLM',
        contextWindow: ctx,
        costInputPer1M: input1M,
        costOutputPer1M: output1M,
        costPer1M: blended,
        throughput:
          typeof ab.tokPerSec === 'number' ? Math.round(ab.tokPerSec) : null,
        ttftMs:
          typeof ab.ttft === 'number' ? Math.round(ab.ttft * 1000) : null,
        mmluPro: mmluVal,
        gpqaDiamond: gpqaVal,
        sweBench: sweVal,
        liveCodeBench: lcbVal,
        // Note: ab.aime in ALL-Bench measures AIME (often with tools), NOT MATH-500; only use authentic MATH-500 scores
        math500: mathVal,
        humanEval: null,
        arenaElo: eloVal,
        liveApiSynced: true,
        hasVerifiedBenchmarks: hasCoreScore,
      });
      existingKeys.add(normName);
    }
  }

  // Step D: Ingest ALL remaining distinct live OpenRouter models so NO model is ever missing!
  for (const item of cleanOrModels) {
    const idLower = item.id.toLowerCase();
    const displayName = cleanDisplayModelName(item.name, item.id);
    const normName = normalizeModelKey(displayName);
    if (existingOrIds.has(idLower) || existingKeys.has(normName)) {
      continue;
    }

    const promptPerToken = parseFloat(item.pricing?.prompt ?? '0');
    const completionPerToken = parseFloat(item.pricing?.completion ?? '0');
    const input1M = Number.isNaN(promptPerToken)
      ? 0
      : Number((Math.max(0, promptPerToken) * 1_000_000).toFixed(3));
    const output1M = Number.isNaN(completionPerToken)
      ? 0
      : Number((Math.max(0, completionPerToken) * 1_000_000).toFixed(3));
    const blended = Number(((input1M * 3 + output1M) / 4).toFixed(2));
    const providerSlug = item.id.split('/')[0] || 'openrouter';
    const liveGpqa = aaGpqaMap.get(normName) ?? null;

    enrichedModels.push({
      id: `or-${idLower.replace(/[^a-z0-9-_]/g, '-')}`,
      openRouterId: item.id,
      name: displayName,
      provider: formatProviderName(providerSlug),
      license: inferLicense(providerSlug, item.id, blended),
      releaseDate: unixToYearMonth(item.created),
      parameters: 'OpenRouter Live',
      contextWindow:
        typeof item.context_length === 'number' && item.context_length > 0
          ? item.context_length
          : 128000,
      costInputPer1M: input1M,
      costOutputPer1M: output1M,
      costPer1M: blended,
      throughput: null,
      ttftMs: null,
      mmluPro: null,
      gpqaDiamond: liveGpqa,
      sweBench: null,
      liveCodeBench: null,
      math500: null,
      humanEval: null,
      arenaElo: null,
      liveApiSynced: true,
      hasVerifiedBenchmarks: false,
    });
    existingKeys.add(normName);
    existingOrIds.add(idLower);
  }

  // Step E: Process Hugging Face Hub Trending Open-Weight API Response
  if (hfResult.status === 'fulfilled' && Array.isArray(hfResult.value)) {
    const hfModels = hfResult.value;
    huggingFaceCount = hfModels.length;
    hfStatus = 'ok';

    const hfMap = new Map<string, any>();
    for (const item of hfModels) {
      if (item && typeof item.id === 'string') {
        hfMap.set(item.id.toLowerCase(), item);
      }
    }

    for (const model of enrichedModels) {
      if (model.hfRepoId) {
        const liveHf = hfMap.get(model.hfRepoId.toLowerCase());
        if (liveHf) {
          model.hfDownloads = liveHf.downloads;
          model.hfLikes = liveHf.likes;
          model.liveApiSynced = true;
        }
      }
    }

    for (const item of hfModels.slice(0, 30)) {
      const author =
        typeof item.id === 'string' ? item.id.split('/')[0] : 'HuggingFace';
      liveCatalog.push({
        id: item.id,
        name: item.id,
        provider: author,
        source: 'HuggingFace Hub API',
        contextLength: 128000,
        promptCostPer1M: 0,
        completionCostPer1M: 0,
        downloads: item.downloads || 0,
        likes: item.likes || 0,
      });
    }
  }

  // Step F: Optional static repository ledger (/data/historical-ledger.json) + persistent Incremental Browser Ledger
  if (typeof window !== 'undefined') {
    try {
      const staticLedgerRes = await fetch('./data/historical-ledger.json', {
        method: 'GET',
        headers: { Accept: 'application/json' },
      });
      if (staticLedgerRes.ok) {
        const staticLedgerData = await staticLedgerRes.json();
        if (Array.isArray(staticLedgerData?.models)) {
          const mergedWithStatic = mergeModelListsIncrementally(
            enrichedModels,
            staticLedgerData.models
          );
          enrichedModels.length = 0;
          enrichedModels.push(...mergedWithStatic);
        }
      }
    } catch {
      // Static ledger file is optional when running in dev or offline
    }
  }

  const finalIncrementalModels = syncIncrementalLocalStorageLedger(enrichedModels);

  const now = Date.now();
  const payload: StoredCachePayload = {
    timestamp: now,
    ttlMinutes,
    models: finalIncrementalModels,
    liveCatalog,
    openRouterCount,
    huggingFaceCount,
    arenaLeaderboardCount,
    apiStatus: {
      openRouter: orStatus,
      huggingFace: hfStatus,
      arenaLeaderboard: arenaStatus,
    },
  };

  try {
    localStorage.setItem(CACHE_KEY_DATA, JSON.stringify(payload));
  } catch {
    // Fallback: if full 360+ models exceed storage quota, cache top 150
    try {
      const compactPayload: StoredCachePayload = {
        ...payload,
        models: finalIncrementalModels.slice(0, 150),
        liveCatalog: liveCatalog.slice(0, 80),
      };
      localStorage.setItem(CACHE_KEY_DATA, JSON.stringify(compactPayload));
    } catch {
      // Ignore localStorage quota issues
    }
  }

  const anySuccess =
    orStatus === 'ok' || hfStatus === 'ok' || arenaStatus === 'ok';

  return {
    models: finalIncrementalModels,
    liveCatalog,
    cacheStats: {
      source: anySuccess ? 'live-api' : 'fallback-baseline',
      lastUpdated: now,
      expiresAt: now + ttlMinutes * 60 * 1000,
      ttlMinutes,
      sizeBytes: getCacheBytesSize(),
      openRouterCount,
      huggingFaceCount,
      arenaLeaderboardCount,
      cacheHits: getCacheHits(),
      apiStatus: {
        openRouter: orStatus,
        huggingFace: hfStatus,
        arenaLeaderboard: arenaStatus,
      },
    },
  };
}

/**
 * Generates an RFC-4180 compliant CSV string from the filtered AI models and visible metrics.
 * Executed 100% locally in the browser for complete privacy.
 */
export function generateBenchmarkCsv(
  models: AIModelBenchmark[],
  visibleMetrics: MetricKey[]
): string {
  const activeDefs = METRIC_DEFINITIONS.filter((d) =>
    visibleMetrics.includes(d.key)
  );

  const headers = [
    'Modello',
    'Provider',
    'Licenza',
    'Parametri',
    'Rilascio',
    ...activeDefs.map((d) => `${d.shortLabel} (${d.unit})`),
    'TTFT Latenza (ms)',
    'Sincronizzato API Live',
  ];

  const escapeCsvCell = (
    val: string | number | boolean | null | undefined
  ): string => {
    if (val === undefined || val === null) return '""';
    const str = String(val).replace(/"/g, '""');
    return `"${str}"`;
  };

  const rows = models.map((model) => {
    const metricCells = activeDefs.map((def) => {
      if (def.key === 'contextWindow') {
        return Math.round(model.contextWindow / 1000);
      }
      const rawVal = model[def.key];
      return typeof rawVal === 'number' ? rawVal.toFixed(def.decimals) : '';
    });

    return [
      model.name,
      model.provider,
      model.license,
      model.parameters,
      model.releaseDate,
      ...metricCells,
      model.ttftMs ?? '',
      model.liveApiSynced ? 'Si' : 'Baseline 2026',
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  return [headers.map(escapeCsvCell).join(','), ...rows].join('\r\n');
}
