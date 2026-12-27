import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  SkipBack,
  SkipForward,
  ArrowLeft,
  Video,
  TrendingUp,
  Trophy,
  Calendar,
  ExternalLink,
  Sun,
  Moon,
  Maximize2,
  Minimize2,
  GripHorizontal,
  ZoomIn,
  ZoomOut,
  Camera,
} from 'lucide-react';
import { AIModelBenchmark } from '../types/benchmark';
import {
  canExportTimelineVideo,
  startCanvasVideoRecording,
  supportsMp4Export,
  type CanvasVideoRecorder,
} from '../utils/videoExporter';

export type TimelineMetricOption =
  | 'average'
  | 'arenaElo'
  | 'humanEval'
  | 'mmluPro'
  | 'gpqaDiamond'
  | 'sweBench'
  | 'liveCodeBench'
  | 'math500';

interface TimelineMetricConfig {
  key: TimelineMetricOption;
  label: string;
  shortLabel: string;
  unit: string;
  decimals: number;
  description: string;
  includePioneers: boolean;
}

const TIMELINE_METRICS: TimelineMetricConfig[] = [
  {
    key: 'average',
    label: 'Media Benchmark (%) · 2018–2026',
    shortLabel: 'Media Benchmark',
    unit: '%',
    decimals: 1,
    description:
      'Asse temporale proporzionale (2018–2026): mostra la reale accelerazione delle uscite e l’evoluzione della Media Benchmark (min 2 test).',
    includePioneers: true,
  },
  {
    key: 'humanEval',
    label: 'HumanEval+ Coding (%) · 2018–2026',
    shortLabel: 'HumanEval+',
    unit: '%',
    decimals: 1,
    description:
      'Evoluzione proporzionale nel tempo della sintesi codice Python pass@1 da GPT-3 (0%, 2020) al 2026.',
    includePioneers: true,
  },
  {
    key: 'arenaElo',
    label: 'Arena ELO (Preferenza Umana)',
    shortLabel: 'Arena ELO',
    unit: 'pt',
    decimals: 0,
    description:
      'Punteggio ELO su confronti ciechi A/B con spaziatura temporale reale dal 2022 al 2026.',
    includePioneers: true,
  },
  {
    key: 'mmluPro',
    label: 'MMLU-Pro (%)',
    shortLabel: 'MMLU-Pro',
    unit: '%',
    decimals: 1,
    description: 'Ragionamento multidisciplinare avanzato a 10 opzioni.',
    includePioneers: false,
  },
  {
    key: 'gpqaDiamond',
    label: 'GPQA Diamond (%)',
    shortLabel: 'GPQA Diamond',
    unit: '%',
    decimals: 1,
    description: 'Scienze e ragionamento di livello dottorato (2022–2026).',
    includePioneers: false,
  },
  {
    key: 'sweBench',
    label: 'SWE-bench Verified (%)',
    shortLabel: 'SWE-bench',
    unit: '%',
    decimals: 1,
    description: 'Ingegneria software autonoma su repository reali (2024–2026).',
    includePioneers: false,
  },
  {
    key: 'liveCodeBench',
    label: 'LiveCodeBench (%)',
    shortLabel: 'LiveCodeBench',
    unit: '%',
    decimals: 1,
    description: 'Programmazione competitiva anti-contaminazione (2025–2026).',
    includePioneers: false,
  },
  {
    key: 'math500',
    label: 'MATH-500 (%)',
    shortLabel: 'MATH-500',
    unit: '%',
    decimals: 1,
    description: 'Matematica avanzata da PaLM 540B (2022) fino al 2026.',
    includePioneers: false,
  },
];

const CORE_PCT_KEYS = [
  'mmluPro',
  'gpqaDiamond',
  'sweBench',
  'liveCodeBench',
  'math500',
  'humanEval',
] as const;

const IT_MONTHS_SHORT = [
  'Gen',
  'Feb',
  'Mar',
  'Apr',
  'Mag',
  'Giu',
  'Lug',
  'Ago',
  'Set',
  'Ott',
  'Nov',
  'Dic',
];

const IT_MONTHS_FULL = [
  'Gennaio',
  'Febbraio',
  'Marzo',
  'Aprile',
  'Maggio',
  'Giugno',
  'Luglio',
  'Agosto',
  'Settembre',
  'Ottobre',
  'Novembre',
  'Dicembre',
];

function parseReleaseSortKey(releaseDate: string): number {
  const cleaned = releaseDate.replace(/\./g, '-').trim();
  const match = cleaned.match(/^(\d{4})-(\d{1,2})(?:-(\d{1,2}))?/);
  if (!match) return 20260101;
  const y = parseInt(match[1], 10);
  const m = Math.min(12, Math.max(1, parseInt(match[2], 10)));
  const d = match[3] ? Math.min(31, Math.max(1, parseInt(match[3], 10))) : 1;
  return y * 10000 + m * 100 + d;
}

function normalizeYearMonth(releaseDate: string): string {
  const cleaned = releaseDate.replace(/\./g, '-').trim();
  const match = cleaned.match(/^(\d{4})-(\d{1,2})/);
  if (!match) return '2026-01';
  const y = match[1];
  const m = String(Math.min(12, Math.max(1, parseInt(match[2], 10)))).padStart(2, '0');
  return `${y}-${m}`;
}

function ymToMonthIndex(ym: string): number {
  const [yStr, mStr] = ym.split('-');
  const y = parseInt(yStr, 10) || 2026;
  const m = parseInt(mStr, 10) || 1;
  return y * 12 + (m - 1);
}

function monthIndexToShortIt(mIdx: number): string {
  const y = Math.floor(mIdx / 12);
  const m = ((mIdx % 12) + 12) % 12;
  return `${IT_MONTHS_SHORT[m]} ${String(y).slice(-2)}`;
}

function monthIndexToFullIt(mIdx: number): string {
  const y = Math.floor(mIdx / 12);
  const m = ((mIdx % 12) + 12) % 12;
  return `${IT_MONTHS_FULL[m]} ${y}`;
}

function formatShortMonthIt(ym: string): string {
  const [y, m] = ym.split('-');
  const monthIdx = parseInt(m, 10) - 1;
  if (Number.isNaN(monthIdx) || monthIdx < 0 || monthIdx > 11) return ym;
  return `${IT_MONTHS_SHORT[monthIdx]} ${y.slice(-2)}`;
}

function formatFullMonthIt(ym: string): string {
  const [y, m] = ym.split('-');
  const monthIdx = parseInt(m, 10) - 1;
  if (Number.isNaN(monthIdx) || monthIdx < 0 || monthIdx > 11) return ym;
  return `${IT_MONTHS_FULL[monthIdx]} ${y}`;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function drawDiamond(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number
) {
  ctx.beginPath();
  ctx.moveTo(cx, cy - radius);
  ctx.lineTo(cx + radius, cy);
  ctx.lineTo(cx, cy + radius);
  ctx.lineTo(cx - radius, cy);
  ctx.closePath();
}

interface TimelineEntry {
  model: AIModelBenchmark;
  score: number | null;
  isPioneerCheckpoint: boolean;
  testCount: number;
  ym: string;
  monthIndex: number;
  timeNorm: number; // Exact proportional calendar coordinate [0..1]
  sortKey: number;
  isRecordBreaker: boolean;
  recordDelta: number;
  runningBest: number | null;
}

interface CanvasPointCoord {
  x: number;
  y: number;
  index: number;
  entry: TimelineEntry;
}

interface HistoricalTimelinePageProps {
  allModels: AIModelBenchmark[];
  filteredModels: AIModelBenchmark[];
  activeFilterCount: number;
  isDark: boolean;
  onToggleDark: () => void;
  onSelectModelDetail: (model: AIModelBenchmark) => void;
  onBackToDashboard: () => void;
}

export const HistoricalTimelinePage: React.FC<HistoricalTimelinePageProps> = ({
  allModels,
  filteredModels,
  activeFilterCount,
  isDark,
  onToggleDark,
  onSelectModelDetail,
  onBackToDashboard,
}) => {
  const [selectedMetric, setSelectedMetric] =
    useState<TimelineMetricOption>('average');
  const [licenseScope, setLicenseScope] = useState<
    'all' | 'Proprietario' | 'Open-Weight'
  >('all');
  const [providerScope, setProviderScope] = useState<string>('all');
  const [useDashboardFilters, setUseDashboardFilters] = useState(false);
  const [showSotaCurve, setShowSotaCurve] = useState(true);
  const [showDensityBars, setShowDensityBars] = useState(true);
  const [speedMultiplier, setSpeedMultiplier] = useState<number>(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [customChartHeight, setCustomChartHeight] = useState<number>(600);
  const [isResizingHeight, setIsResizingHeight] = useState(false);

  // Normalized X-axis zoom window [0..1] over the proportional calendar timeline
  const [zoomRange, setZoomRange] = useState<[number, number]>([0, 1]);
  const [dragSelectPx, setDragSelectPx] = useState<{
    startX: number;
    currentX: number;
  } | null>(null);

  const [isPlaying, setIsPlaying] = useState<boolean>(() => {
    if (typeof window !== 'undefined' && window.matchMedia) {
      return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
    return true;
  });
  const [progress, setProgress] = useState<number>(() => {
    if (typeof window !== 'undefined' && window.matchMedia) {
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 1
        : 0;
    }
    return 0;
  });
  const [hoveredPoint, setHoveredPoint] = useState<{
    entry: TimelineEntry;
    x: number;
    y: number;
    canvasW: number;
    canvasH: number;
  } | null>(null);
  const [isRecordingWebm, setIsRecordingWebm] = useState(false);
  const [recordEndHoldPulse, setRecordEndHoldPulse] = useState(0);
  const [recordingStatus, setRecordingStatus] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [canvasSize, setCanvasSize] = useState({ width: 1200, height: 600 });
  const pointCoordsRef = useRef<CanvasPointCoord[]>([]);
  const progressRef = useRef(progress);
  progressRef.current = progress;
  const videoRecorderRef = useRef<CanvasVideoRecorder | null>(null);
  const resizeStartRef = useRef<{ startY: number; startHeight: number } | null>(
    null
  );
  const plotBoundsRef = useRef({ padLeft: 60, plotW: 1000 });
  const suppressNextClickRef = useRef(false);

  const metricConfig = useMemo(
    () =>
      TIMELINE_METRICS.find((m) => m.key === selectedMetric) ||
      TIMELINE_METRICS[0],
    [selectedMetric]
  );

  // Escape exits fullscreen
  useEffect(() => {
    if (!isFullscreen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsFullscreen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isFullscreen]);

  // Bottom handle drag-resize height
  useEffect(() => {
    if (!isResizingHeight) return;
    const onPointerMove = (e: PointerEvent) => {
      if (!resizeStartRef.current) return;
      const deltaY = e.clientY - resizeStartRef.current.startY;
      const nextHeight = Math.min(
        960,
        Math.max(420, resizeStartRef.current.startHeight + deltaY)
      );
      setCustomChartHeight(Math.round(nextHeight));
    };
    const onPointerUp = () => {
      setIsResizingHeight(false);
      resizeStartRef.current = null;
    };
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };
  }, [isResizingHeight]);

  // Build chronologically sorted entries with true proportional calendar positions
  const { timelineEntries, minMonthIdx, maxMonthIdx, totalMonthsSpan, monthCounts } =
    useMemo(() => {
      const sourcePool =
        useDashboardFilters && activeFilterCount > 0 ? filteredModels : allModels;

      const rawItems: Array<{
        model: AIModelBenchmark;
        score: number | null;
        isPioneerCheckpoint: boolean;
        testCount: number;
        ym: string;
        monthIndex: number;
        sortKey: number;
      }> = [];

      for (const model of sourcePool) {
        if (licenseScope !== 'all' && model.license !== licenseScope) {
          continue;
        }
        if (providerScope !== 'all' && model.provider !== providerScope) {
          continue;
        }
        const isAllowedRegular =
          model.hasVerifiedBenchmarks !== false || model.isCustomLocal;

        if (selectedMetric === 'average') {
          const vals = CORE_PCT_KEYS.map((k) => model[k]).filter(
            (v): v is number => typeof v === 'number' && !Number.isNaN(v)
          );
          if (vals.length >= 2 && isAllowedRegular) {
            const avg = Number(
              (vals.reduce((sum, v) => sum + v, 0) / vals.length).toFixed(1)
            );
            const ym = normalizeYearMonth(model.releaseDate);
            rawItems.push({
              model,
              score: avg,
              isPioneerCheckpoint: false,
              testCount: vals.length,
              ym,
              monthIndex: ymToMonthIndex(ym),
              sortKey: parseReleaseSortKey(model.releaseDate),
            });
          } else if (model.isHistoricalMilestone && metricConfig.includePioneers) {
            const ym = normalizeYearMonth(model.releaseDate);
            rawItems.push({
              model,
              score: null,
              isPioneerCheckpoint: true,
              testCount: 0,
              ym,
              monthIndex: ymToMonthIndex(ym),
              sortKey: parseReleaseSortKey(model.releaseDate),
            });
          }
        } else {
          const val = model[selectedMetric];
          if (typeof val === 'number' && !Number.isNaN(val) && isAllowedRegular) {
            const ym = normalizeYearMonth(model.releaseDate);
            rawItems.push({
              model,
              score: val,
              isPioneerCheckpoint: false,
              testCount: 1,
              ym,
              monthIndex: ymToMonthIndex(ym),
              sortKey: parseReleaseSortKey(model.releaseDate),
            });
          } else if (
            model.isHistoricalMilestone &&
            metricConfig.includePioneers &&
            parseReleaseSortKey(model.releaseDate) <= 20221001
          ) {
            const ym = normalizeYearMonth(model.releaseDate);
            rawItems.push({
              model,
              score: null,
              isPioneerCheckpoint: true,
              testCount: 0,
              ym,
              monthIndex: ymToMonthIndex(ym),
              sortKey: parseReleaseSortKey(model.releaseDate),
            });
          }
        }
      }

      rawItems.sort((a, b) => {
        if (a.monthIndex !== b.monthIndex) return a.monthIndex - b.monthIndex;
        if (a.sortKey !== b.sortKey) return a.sortKey - b.sortKey;
        const sa = a.score ?? -1;
        const sb = b.score ?? -1;
        if (sa !== sb) return sa - sb;
        return a.model.name.localeCompare(b.model.name);
      });

      if (rawItems.length === 0) {
        return {
          timelineEntries: [] as TimelineEntry[],
          minMonthIdx: 2018 * 12 + 5,
          maxMonthIdx: 2026 * 12 + 11,
          totalMonthsSpan: 103,
          monthCounts: new Map<number, number>(),
        };
      }

      const minM = rawItems[0].monthIndex;
      const maxM = rawItems[rawItems.length - 1].monthIndex;
      const span = Math.max(1, maxM - minM + 1);

      const mCounts = new Map<number, number>();
      const mSlots = new Map<number, number>();
      for (const item of rawItems) {
        mCounts.set(item.monthIndex, (mCounts.get(item.monthIndex) ?? 0) + 1);
      }

      let runningBest: number | null = null;
      const entries: TimelineEntry[] = rawItems.map((item) => {
        const countInMonth = mCounts.get(item.monthIndex) ?? 1;
        const slotIdx = mSlots.get(item.monthIndex) ?? 0;
        mSlots.set(item.monthIndex, slotIdx + 1);

        // True proportional calendar position: month offset + gentle sub-month spread so simultaneous releases stay readable inside the same month column
        const subOffset =
          countInMonth === 1
            ? 0.5
            : 0.14 + (slotIdx / (countInMonth - 1)) * 0.72;
        const timeNorm = (item.monthIndex - minM + subOffset) / span;

        if (item.score === null) {
          return {
            ...item,
            timeNorm,
            isRecordBreaker: false,
            recordDelta: 0,
            runningBest,
          };
        }

        const prevBest = runningBest;
        const isRecordBreaker = prevBest === null || item.score > prevBest;
        const recordDelta =
          prevBest === null
            ? 0
            : Number((item.score - prevBest).toFixed(metricConfig.decimals));
        if (prevBest === null || item.score > prevBest) {
          runningBest = item.score;
        }
        return {
          ...item,
          timeNorm,
          isRecordBreaker,
          recordDelta,
          runningBest,
        };
      });

      return {
        timelineEntries: entries,
        minMonthIdx: minM,
        maxMonthIdx: maxM,
        totalMonthsSpan: span,
        monthCounts: mCounts,
      };
    }, [
      allModels,
      filteredModels,
      useDashboardFilters,
      activeFilterCount,
      licenseScope,
      providerScope,
      selectedMetric,
      metricConfig.decimals,
      metricConfig.includePioneers,
    ]);

  const timelineProviders = useMemo(() => {
    const set = new Set<string>();
    for (const m of allModels) {
      if (m.hasVerifiedBenchmarks !== false || m.isCustomLocal) {
        set.add(m.provider);
      }
    }
    return Array.from(set).sort();
  }, [allModels]);

  const maxMonthDensity = useMemo(() => {
    let m = 1;
    monthCounts.forEach((v) => {
      if (v > m) m = v;
    });
    return m;
  }, [monthCounts]);

  const hasAnyPioneerCheckpoints = useMemo(
    () => timelineEntries.some((e) => e.isPioneerCheckpoint),
    [timelineEntries]
  );

  // Active proportional playhead bounds matching the current zoomRange
  const activeStartNorm = useMemo(() => {
    if (timelineEntries.length === 0) return 0;
    return Math.max(zoomRange[0], timelineEntries[0].timeNorm);
  }, [timelineEntries, zoomRange]);

  const activeEndNorm = useMemo(() => {
    if (timelineEntries.length === 0) return 1;
    const lastT = timelineEntries[timelineEntries.length - 1].timeNorm;
    return Math.max(activeStartNorm + 0.001, Math.min(zoomRange[1], lastT));
  }, [timelineEntries, zoomRange, activeStartNorm]);

  const playheadTimeNorm =
    activeStartNorm + progress * (activeEndNorm - activeStartNorm);

  const playheadMonthIdx = useMemo(() => {
    const rawM = minMonthIdx + Math.floor(playheadTimeNorm * totalMonthsSpan);
    return Math.min(maxMonthIdx, Math.max(minMonthIdx, rawM));
  }, [minMonthIdx, maxMonthIdx, playheadTimeNorm, totalMonthsSpan]);

  // Precompute Y-axis domain cleanly over numeric benchmark entries
  const yDomain = useMemo(() => {
    const scores = timelineEntries
      .map((e) => e.score)
      .filter((s): s is number => s !== null);
    if (scores.length === 0) {
      return { min: 0, max: 100, step: 20 };
    }
    const rawMin = Math.min(...scores);
    const rawMax = Math.max(...scores);

    if (metricConfig.unit === '%') {
      const min = Math.max(0, Math.floor((rawMin - 6) / 5) * 5);
      const max = Math.min(100, Math.ceil((rawMax + 4) / 5) * 5);
      const span = max - min;
      const step = span <= 30 ? 5 : span <= 60 ? 10 : 20;
      return { min, max: Math.max(min + 10, max), step };
    } else {
      const min = Math.max(900, Math.floor((rawMin - 30) / 50) * 50);
      const max = Math.ceil((rawMax + 30) / 50) * 50;
      const span = max - min;
      const step = span > 350 ? 100 : 50;
      return { min, max: Math.max(min + 100, max), step };
    }
  }, [timelineEntries, metricConfig.unit]);

  // Keep canvas size synced with container via ResizeObserver
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setCanvasSize({
          width: Math.floor(rect.width),
          height: Math.floor(rect.height),
        });
      }
    };
    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(el);
    return () => observer.disconnect();
  }, [isFullscreen, customChartHeight]);

  // Playback animation loop sweeping at true proportional calendar pace
  useEffect(() => {
    if (!isPlaying || timelineEntries.length <= 1) return;

    let rafId = 0;
    let lastTs = performance.now();
    const spanRatio = Math.max(0.15, zoomRange[1] - zoomRange[0]);
    const baseDurationMs = Math.max(8500, 19500 * spanRatio);

    const tick = (now: number) => {
      const dt = Math.min(80, now - lastTs);
      lastTs = now;
      const effectiveSpeed = isRecordingWebm ? 1.35 : speedMultiplier;
      const delta = (dt / baseDurationMs) * effectiveSpeed;

      setProgress((prev) => {
        const next = prev + delta;
        if (next >= 1) {
          setIsPlaying(false);
          return 1;
        }
        return next;
      });

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, speedMultiplier, timelineEntries.length, isRecordingWebm, zoomRange]);

  const handleStep = useCallback(
    (dir: -1 | 1) => {
      if (timelineEntries.length <= 1) return;
      setIsPlaying(false);
      const span = Math.max(0.001, activeEndNorm - activeStartNorm);
      let currentIdx = -1;
      for (let i = 0; i < timelineEntries.length; i++) {
        if (timelineEntries[i].timeNorm <= playheadTimeNorm + 0.0005) {
          currentIdx = i;
        } else {
          break;
        }
      }
      const targetIdx =
        dir === 1
          ? Math.min(timelineEntries.length - 1, Math.max(0, currentIdx + 1))
          : Math.max(0, currentIdx - 1);
      const targetT = timelineEntries[targetIdx].timeNorm;
      const nextProgress = Math.min(
        1,
        Math.max(0, (targetT - activeStartNorm) / span)
      );
      setProgress(nextProgress);
    },
    [timelineEntries, activeStartNorm, activeEndNorm, playheadTimeNorm]
  );

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'SELECT' ||
          target.tagName === 'TEXTAREA')
      ) {
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        if (timelineEntries.length > 1) {
          if (progressRef.current >= 0.999) {
            setProgress(0);
            setIsPlaying(true);
          } else {
            setIsPlaying((p) => !p);
          }
        }
      } else if (e.code === 'ArrowRight' && timelineEntries.length > 1) {
        e.preventDefault();
        handleStep(1);
      } else if (e.code === 'ArrowLeft' && timelineEntries.length > 1) {
        e.preventDefault();
        handleStep(-1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [timelineEntries.length, handleStep]);

  const finalizeVideoRecording = useCallback(async () => {
    const rec = videoRecorderRef.current;
    if (!rec) return;
    videoRecorderRef.current = null;
    setRecordingStatus('Finalizzazione file video...');
    try {
      const result = await rec.stop();
      const url = URL.createObjectURL(result.blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ai-benchmark-timeline-${selectedMetric}.${result.extension}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
      const secs = Math.max(1, Math.round(result.durationSec));
      setRecordingStatus(
        `Video .${result.extension} (${secs}s) esportato — pronto per Facebook e social.`
      );
    } catch {
      setRecordingStatus('Errore durante la finalizzazione del video.');
    } finally {
      setIsRecordingWebm(false);
      setRecordEndHoldPulse(0);
      window.setTimeout(() => setRecordingStatus(null), 5000);
    }
  }, [selectedMetric]);

  // Hold final frame with lightweight redraws so the final Record Storico Assoluto stays clearly visible in the exported video
  useEffect(() => {
    if (isRecordingWebm && progress >= 1 && videoRecorderRef.current) {
      const pulseInterval = window.setInterval(() => {
        setRecordEndHoldPulse((p) => p + 1);
      }, 70);
      const timer = window.setTimeout(() => {
        window.clearInterval(pulseInterval);
        setRecordEndHoldPulse(0);
        void finalizeVideoRecording();
      }, 1850);
      return () => {
        window.clearInterval(pulseInterval);
        window.clearTimeout(timer);
      };
    }
    setRecordEndHoldPulse(0);
  }, [isRecordingWebm, progress, finalizeVideoRecording]);

  useEffect(() => {
    return () => {
      if (videoRecorderRef.current) {
        videoRecorderRef.current.abort();
        videoRecorderRef.current = null;
      }
    };
  }, []);

  // Derive revealed entries up to current proportional playheadTimeNorm
  const currentMaxIdx = useMemo(() => {
    if (timelineEntries.length === 0) return -1;
    let last = -1;
    for (let i = 0; i < timelineEntries.length; i++) {
      if (timelineEntries[i].timeNorm <= playheadTimeNorm + 0.0005) {
        last = i;
      } else {
        break;
      }
    }
    return last;
  }, [timelineEntries, playheadTimeNorm]);

  const revealedEntries = useMemo(
    () => (currentMaxIdx >= 0 ? timelineEntries.slice(0, currentMaxIdx + 1) : []),
    [timelineEntries, currentMaxIdx]
  );

  const currentFocusEntry =
    currentMaxIdx >= 0 ? timelineEntries[currentMaxIdx] : null;

  const numericRevealed = useMemo(
    () =>
      revealedEntries.filter(
        (e): e is TimelineEntry & { score: number } => e.score !== null
      ),
    [revealedEntries]
  );

  const compareLeaderRank = useCallback(
    (
      a: TimelineEntry & { score: number },
      b: TimelineEntry & { score: number }
    ): number => {
      if (a.score !== b.score) return a.score - b.score;
      const eloA = a.model.arenaElo ?? 0;
      const eloB = b.model.arenaElo ?? 0;
      if (eloA !== eloB) return eloA - eloB;
      const aaA = a.model.aaIntelligenceIndex ?? 0;
      const aaB = b.model.aaIntelligenceIndex ?? 0;
      if (aaA !== aaB) return aaA - aaB;
      if (a.monthIndex !== b.monthIndex) return a.monthIndex - b.monthIndex;
      return a.model.name.localeCompare(b.model.name);
    },
    []
  );

  const historicalLeader = useMemo(() => {
    if (numericRevealed.length === 0) return null;
    return numericRevealed.reduce((best, item) =>
      compareLeaderRank(item, best) > 0 ? item : best
    );
  }, [numericRevealed, compareLeaderRank]);

  const historicalOpenLeader = useMemo(() => {
    const openOnes = numericRevealed.filter(
      (e) => e.model.license === 'Open-Weight'
    );
    if (openOnes.length === 0) return null;
    return openOnes.reduce((best, item) =>
      compareLeaderRank(item, best) > 0 ? item : best
    );
  }, [numericRevealed, compareLeaderRank]);

  const topRankAtMoment = useMemo(() => {
    return [...numericRevealed]
      .sort((a, b) => compareLeaderRank(b, a))
      .slice(0, 8);
  }, [numericRevealed, compareLeaderRank]);

  const recentDrops = useMemo(() => {
    return [...revealedEntries].reverse().slice(0, 18);
  }, [revealedEntries]);

  // Per-year statistics: release count, average intelligence, and max intelligence reached
  const yearStatsMap = useMemo(() => {
    const map = new Map<
      number,
      {
        year: number;
        totalCount: number;
        revealedCount: number;
        displayCount: number;
        avgScore: number | null;
        maxScore: number | null;
        isReached: boolean;
      }
    >();

    const minY = Math.floor(minMonthIdx / 12);
    const maxY = Math.floor(maxMonthIdx / 12);

    for (let yr = minY; yr <= maxY; yr++) {
      const allInYr: TimelineEntry[] = [];
      const revInYr: TimelineEntry[] = [];

      for (let i = 0; i < timelineEntries.length; i++) {
        const entry = timelineEntries[i];
        if (Math.floor(entry.monthIndex / 12) === yr) {
          allInYr.push(entry);
          if (i <= currentMaxIdx) {
            revInYr.push(entry);
          }
        }
      }

      const isReached = revInYr.length > 0;
      const targetPool = isReached ? revInYr : allInYr;
      const numericScores = targetPool
        .map((e) => e.score)
        .filter((s): s is number => typeof s === 'number' && !Number.isNaN(s));

      let avgScore: number | null = null;
      let maxScore: number | null = null;

      if (numericScores.length > 0) {
        avgScore = Number(
          (
            numericScores.reduce((sum, v) => sum + v, 0) / numericScores.length
          ).toFixed(metricConfig.decimals)
        );
        maxScore = Number(
          Math.max(...numericScores).toFixed(metricConfig.decimals)
        );
      }

      map.set(yr, {
        year: yr,
        totalCount: allInYr.length,
        revealedCount: revInYr.length,
        displayCount: isReached ? revInYr.length : allInYr.length,
        avgScore,
        maxScore,
        isReached,
      });
    }

    return map;
  }, [
    timelineEntries,
    currentMaxIdx,
    minMonthIdx,
    maxMonthIdx,
    metricConfig.decimals,
  ]);

  // Draw High-DPI Proportional Calendar Timeline Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const width = canvasSize.width;
    const height = canvasSize.height;
    if (
      canvas.width !== Math.round(width * dpr) ||
      canvas.height !== Math.round(height * dpr)
    ) {
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const bgCanvas = isDark ? '#0f172a' : '#ffffff';
    const altBandBg = isDark
      ? 'rgba(30, 41, 59, 0.34)'
      : 'rgba(241, 245, 249, 0.65)';
    const gridColor = isDark
      ? 'rgba(148, 163, 184, 0.14)'
      : 'rgba(15, 23, 42, 0.08)';
    const axisLabelColor = isDark ? '#94a3b8' : '#64748b';
    const textMainColor = isDark ? '#f1f5f9' : '#0f172a';
    const sotaStrokeColor = isDark ? '#60a5fa' : '#2563eb';
    const propColor = isDark ? '#3b82f6' : '#2563eb';
    const openColor = isDark ? '#10b981' : '#059669';
    const customColor = isDark ? '#f59e0b' : '#d97706';
    const pioneerColor = isDark ? '#fbbf24' : '#d97706';

    ctx.fillStyle = bgCanvas;
    ctx.fillRect(0, 0, width, height);

    if (timelineEntries.length === 0) {
      pointCoordsRef.current = [];
      return;
    }

    const padLeft = width < 560 ? 48 : 60;
    const padRight = width < 560 ? 22 : 34;
    const padTop = 42;
    const densityReserve = showDensityBars ? 26 : 0;
    const pioneerReserve = hasAnyPioneerCheckpoints ? 30 : 0;
    const padBottom = 56 + pioneerReserve + densityReserve;
    const plotW = Math.max(120, width - padLeft - padRight);
    const plotH = Math.max(140, height - padTop - padBottom);
    const pioneerY = padTop + plotH + 18;
    const densityBaseY = padTop + plotH + pioneerReserve + densityReserve;
    const xAxisY = densityBaseY + 8;

    plotBoundsRef.current = { padLeft, plotW };

    const [zStart, zEnd] = zoomRange;
    const zSpan = Math.max(0.02, zEnd - zStart);
    const mapTimeToX = (tNorm: number) =>
      padLeft + ((tNorm - zStart) / zSpan) * plotW;
    const getY = (score: number) => {
      const norm = (score - yDomain.min) / Math.max(1, yDomain.max - yDomain.min);
      return padTop + plotH - Math.min(1, Math.max(0, norm)) * plotH;
    };

    // Visible month range inside zoom window
    const visibleMonthsSpan = zSpan * totalMonthsSpan;

    // 1. Alternating Year Background Bands & Vertical Gridlines (Proportional Calendar Scale)
    const minYear = Math.floor(minMonthIdx / 12);
    const maxYear = Math.floor(maxMonthIdx / 12);

    ctx.save();
    ctx.beginPath();
    ctx.rect(padLeft, padTop - 6, plotW, plotH + pioneerReserve + densityReserve + 12);
    ctx.clip();

    for (let yr = minYear; yr <= maxYear; yr++) {
      const janIdx = yr * 12;
      const decEndIdx = (yr + 1) * 12;
      const t1 = (janIdx - minMonthIdx) / totalMonthsSpan;
      const t2 = (decEndIdx - minMonthIdx) / totalMonthsSpan;
      const x1 = mapTimeToX(t1);
      const x2 = mapTimeToX(t2);

      if (yr % 2 === 1) {
        ctx.fillStyle = altBandBg;
        ctx.fillRect(x1, padTop, x2 - x1, plotH + pioneerReserve);
      }

      if (x1 >= padLeft - 2 && x1 <= padLeft + plotW + 2) {
        ctx.strokeStyle = gridColor;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x1, padTop);
        ctx.lineTo(x1, padTop + plotH + pioneerReserve + densityReserve);
        ctx.stroke();
      }
    }

    // 2. Release Density Histogram Strip along the bottom (shows bursts per month!)
    if (showDensityBars) {
      const monthPixelW = plotW / Math.max(1, visibleMonthsSpan);
      const barW = Math.max(2, monthPixelW * 0.72);
      monthCounts.forEach((count, mIdx) => {
        const mStartT = (mIdx - minMonthIdx) / totalMonthsSpan;
        const mCenterT = (mIdx - minMonthIdx + 0.5) / totalMonthsSpan;
        if (mStartT > playheadTimeNorm + 0.002) return;
        const bx = mapTimeToX(mCenterT) - barW / 2;
        if (bx + barW < padLeft || bx > padLeft + plotW) return;
        const barH = Math.max(3, (count / maxMonthDensity) * 20);
        ctx.fillStyle = isDark
          ? 'rgba(59, 130, 246, 0.45)'
          : 'rgba(37, 99, 235, 0.34)';
        ctx.fillRect(bx, densityBaseY - barH, barW, barH);
      });
    }

    // 2b. Documentary Era Watermark + Active Year Release Count, Average & Max Intelligence
    const activeYear = Math.floor(playheadMonthIdx / 12);
    const activeYrStats = yearStatsMap.get(activeYear);
    const activeEraLabel =
      activeYear <= 2021
        ? 'CAPITOLO I · ERA PIONIERI & PRE-TRAINING'
        : activeYear <= 2023
        ? 'CAPITOLO II · RIVOLUZIONE CHAT & RLHF'
        : activeYear <= 2024
        ? 'CAPITOLO III · FRONTIERA MULTIMODALE & REASONING'
        : 'CAPITOLO IV · ESPLOSIONE AGENTICA & SOTA 2025–2026';

    if (width >= 540) {
      ctx.save();
      ctx.font = "800 44px 'JetBrains Mono', monospace";
      const yearStr = String(activeYear);
      const yearW = ctx.measureText(yearStr).width;
      ctx.fillStyle = isDark
        ? 'rgba(148, 163, 184, 0.16)'
        : 'rgba(15, 23, 42, 0.11)';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(yearStr, padLeft + 14, padTop + 8);

      if (activeYrStats) {
        const statsX = padLeft + 14 + yearW + 14;
        const unitSuffix =
          metricConfig.unit === '%' ? '%' : ` ${metricConfig.unit}`;
        const countLabel =
          activeYrStats.revealedCount > 0 &&
          activeYrStats.revealedCount < activeYrStats.totalCount
            ? `${activeYrStats.revealedCount}/${activeYrStats.totalCount} RILASCI NELL'ANNO`
            : `${activeYrStats.displayCount} ${
                activeYrStats.displayCount === 1
                  ? "RILASCIO NELL'ANNO"
                  : "RILASCI NELL'ANNO"
              }`;
        const intelLabel =
          activeYrStats.avgScore !== null && activeYrStats.maxScore !== null
            ? `INTELLIGENZA MEDIA: ${activeYrStats.avgScore.toFixed(
                metricConfig.decimals
              )}${unitSuffix}  ·  MAX: ${activeYrStats.maxScore.toFixed(
                metricConfig.decimals
              )}${unitSuffix}`
            : 'ERA PIONIERI PRE-BENCHMARK MODERNI';

        ctx.font = "700 11px 'JetBrains Mono', monospace";
        ctx.fillStyle = isDark
          ? 'rgba(96, 165, 250, 0.9)'
          : 'rgba(37, 99, 235, 0.88)';
        ctx.fillText(countLabel, statsX, padTop + 14);

        ctx.font = "600 11px 'JetBrains Mono', monospace";
        ctx.fillStyle = isDark
          ? 'rgba(226, 232, 240, 0.85)'
          : 'rgba(30, 41, 59, 0.85)';
        ctx.fillText(intelLabel, statsX, padTop + 31);
      }

      ctx.font = "600 10px 'JetBrains Mono', monospace";
      ctx.fillStyle = isDark
        ? 'rgba(148, 163, 184, 0.58)'
        : 'rgba(100, 116, 139, 0.78)';
      ctx.fillText(activeEraLabel, padLeft + 16, padTop + 56);
      ctx.restore();
    }

    // Reserve HUD bounding box so point labels never overlap the on-canvas Record card
    const recordHudBox =
      width >= 540 && plotH >= 220
        ? {
            x: padLeft + 14,
            y: padTop + 74,
            w: Math.min(318, Math.max(246, Math.floor(plotW * 0.34))),
            h: historicalOpenLeader && plotH >= 270 ? 84 : 58,
          }
        : null;

    const milestones = [
      { ym: '2020-06', label: 'GPT-3' },
      { ym: '2022-11', label: 'ChatGPT' },
      { ym: '2024-09', label: 'o1 Reasoning' },
      { ym: '2025-01', label: 'DeepSeek-R1' },
    ];
    let lastMilestoneRight = -Infinity;
    for (const ms of milestones) {
      const mIdx = ymToMonthIndex(ms.ym);
      if (mIdx < minMonthIdx || mIdx > maxMonthIdx) continue;
      const tNorm = (mIdx - minMonthIdx + 0.5) / totalMonthsSpan;
      if (tNorm > playheadTimeNorm + 0.005) continue;
      const mx = mapTimeToX(tNorm);
      if (mx < padLeft + 30 || mx > padLeft + plotW - 30) continue;

      ctx.font = "500 9.5px 'JetBrains Mono', monospace";
      const tw = ctx.measureText(ms.label).width;
      if (mx - tw / 2 > lastMilestoneRight + 16) {
        ctx.strokeStyle = isDark
          ? 'rgba(148, 163, 184, 0.22)'
          : 'rgba(100, 116, 139, 0.22)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(mx, padTop);
        ctx.lineTo(mx, padTop + 14);
        ctx.stroke();

        ctx.fillStyle = isDark
          ? 'rgba(148, 163, 184, 0.65)'
          : 'rgba(100, 116, 139, 0.75)';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(ms.label, mx, padTop + 16);
        lastMilestoneRight = mx + tw / 2;
      }
    }
    ctx.restore();

    // 3. Horizontal Gridlines & Y-axis labels
    ctx.font = "500 11px 'JetBrains Mono', monospace";
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';

    for (let v = yDomain.min; v <= yDomain.max + 0.001; v += yDomain.step) {
      const y = getY(v);
      ctx.strokeStyle = gridColor;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padLeft, y);
      ctx.lineTo(padLeft + plotW, y);
      ctx.stroke();

      ctx.fillStyle = axisLabelColor;
      const labelTxt =
        metricConfig.unit === '%' ? `${Math.round(v)}%` : `${Math.round(v)}`;
      ctx.fillText(labelTxt, padLeft - 10, y);
    }

    // Pioneer Baseline Rail separator & label
    if (hasAnyPioneerCheckpoints) {
      ctx.save();
      ctx.strokeStyle = isDark
        ? 'rgba(251, 191, 36, 0.25)'
        : 'rgba(217, 119, 6, 0.22)';
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(padLeft, pioneerY);
      ctx.lineTo(padLeft + plotW, pioneerY);
      ctx.stroke();
      ctx.restore();

      ctx.font = "500 10px 'DM Sans', sans-serif";
      ctx.fillStyle = pioneerColor;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText('Pionieri', padLeft - 10, pioneerY);
    }

    if (showDensityBars) {
      ctx.font = "500 10px 'DM Sans', sans-serif";
      ctx.fillStyle = axisLabelColor;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText('Uscite/mese', padLeft - 10, densityBaseY - 8);
    }

    // 4. Adaptive Proportional Time Axis Ticks (Years with Release Count + Avg & Max Intelligence)
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    let lastTickRight = -Infinity;

    if (visibleMonthsSpan > 30) {
      for (let yr = minYear; yr <= maxYear; yr++) {
        const startM = Math.max(minMonthIdx, yr * 12);
        const endM = Math.min(maxMonthIdx + 1, (yr + 1) * 12);
        const t1 = (startM - minMonthIdx) / totalMonthsSpan;
        const t2 = (endM - minMonthIdx) / totalMonthsSpan;
        const colW = mapTimeToX(t2) - mapTimeToX(t1);
        const midT = ((startM + endM) / 2 - minMonthIdx) / totalMonthsSpan;
        const cx = mapTimeToX(midT);
        if (cx < padLeft + 14 || cx > padLeft + plotW - 14) continue;

        const yStats = yearStatsMap.get(yr);
        const count = yStats?.displayCount ?? 0;
        const isCurrentYr = yr === activeYear;
        const unitShort = metricConfig.unit === '%' ? '%' : '';

        const topLine =
          colW >= 115
            ? `${yr} · ${count} ${count === 1 ? 'ril.' : 'ril.'}`
            : `${yr} (${count})`;

        const subLine =
          yStats && yStats.avgScore !== null && yStats.maxScore !== null
            ? colW >= 118
              ? `Med ${yStats.avgScore.toFixed(metricConfig.decimals)}${unitShort} · Max ${yStats.maxScore.toFixed(metricConfig.decimals)}${unitShort}`
              : `M:${yStats.avgScore.toFixed(metricConfig.decimals)}${unitShort} · Mx:${yStats.maxScore.toFixed(metricConfig.decimals)}${unitShort}`
            : count > 0
            ? 'Pionieri'
            : '';

        ctx.font = isCurrentYr
          ? "700 11px 'JetBrains Mono', monospace"
          : "600 10.5px 'JetBrains Mono', monospace";
        const topW = ctx.measureText(topLine).width;
        ctx.font = "500 9.5px 'JetBrains Mono', monospace";
        const subW = subLine ? ctx.measureText(subLine).width : 0;
        const maxW = Math.max(topW, subW);

        if (cx - maxW / 2 > lastTickRight + 6) {
          ctx.font = isCurrentYr
            ? "700 11px 'JetBrains Mono', monospace"
            : "600 10.5px 'JetBrains Mono', monospace";
          ctx.fillStyle = isCurrentYr
            ? isDark
              ? '#60a5fa'
              : '#2563eb'
            : yStats?.isReached
            ? isDark
              ? '#cbd5e1'
              : '#334155'
            : axisLabelColor;
          ctx.fillText(topLine, cx, xAxisY);

          if (subLine) {
            ctx.font = "500 9.5px 'JetBrains Mono', monospace";
            ctx.fillStyle = isCurrentYr
              ? isDark
                ? '#93c5fd'
                : '#1d4ed8'
              : axisLabelColor;
            ctx.fillText(subLine, cx, xAxisY + 14);
          }

          lastTickRight = cx + maxW / 2;
        }
      }
    } else {
      const stepMonths = visibleMonthsSpan <= 12 ? 1 : 3;
      const rawStartM = Math.floor(minMonthIdx + zStart * totalMonthsSpan);
      const startM = Math.floor(rawStartM / stepMonths) * stepMonths;
      const endM = Math.ceil(minMonthIdx + zEnd * totalMonthsSpan);
      for (let mIdx = startM; mIdx <= endM; mIdx += stepMonths) {
        const cx = mapTimeToX((mIdx - minMonthIdx + 0.5) / totalMonthsSpan);
        if (cx < padLeft + 14 || cx > padLeft + plotW - 14) continue;
        const txt = monthIndexToShortIt(mIdx);
        ctx.font = "500 11px 'DM Sans', sans-serif";
        const tw = ctx.measureText(txt).width;
        if (cx - tw / 2 > lastTickRight + 10) {
          ctx.fillStyle = axisLabelColor;
          ctx.fillText(txt, cx, xAxisY);
          lastTickRight = cx + tw / 2;
        }
      }
    }

    // 5. Draw SOTA World-Record Frontier Curve & Points Clipped to Plot Area
    ctx.save();
    ctx.beginPath();
    ctx.rect(padLeft, padTop - 12, plotW, plotH + pioneerReserve + 20);
    ctx.clip();

    const playheadX = mapTimeToX(playheadTimeNorm);

    if (showSotaCurve && currentMaxIdx >= 0) {
      let firstNumericIdx = -1;
      for (let i = 0; i <= currentMaxIdx; i++) {
        if (timelineEntries[i].runningBest !== null) {
          firstNumericIdx = i;
          break;
        }
      }

      if (firstNumericIdx !== -1) {
        const firstScore = timelineEntries[firstNumericIdx].runningBest!;
        const firstX = mapTimeToX(timelineEntries[firstNumericIdx].timeNorm);
        const firstY = getY(firstScore);

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(firstX, firstY);

        let lastValidBest = firstScore;
        for (let i = firstNumericIdx + 1; i <= currentMaxIdx; i++) {
          const best = timelineEntries[i].runningBest;
          if (best === null) continue;
          const x = mapTimeToX(timelineEntries[i].timeNorm);
          const prevY = getY(lastValidBest);
          const curY = getY(best);
          ctx.lineTo(x, prevY);
          if (curY !== prevY) {
            ctx.lineTo(x, curY);
          }
          lastValidBest = best;
        }

        const activeRecordY = getY(lastValidBest);
        if (playheadX > firstX) {
          ctx.lineTo(playheadX, activeRecordY);
        }

        ctx.strokeStyle = sotaStrokeColor;
        ctx.lineWidth = 2.5;
        ctx.lineJoin = 'round';
        ctx.stroke();

        ctx.lineTo(Math.max(firstX, playheadX), padTop + plotH);
        ctx.lineTo(firstX, padTop + plotH);
        ctx.closePath();
        const grad = ctx.createLinearGradient(0, padTop, 0, padTop + plotH);
        grad.addColorStop(
          0,
          isDark ? 'rgba(59, 130, 246, 0.22)' : 'rgba(37, 99, 235, 0.13)'
        );
        grad.addColorStop(1, 'rgba(37, 99, 235, 0.01)');
        ctx.fillStyle = grad;
        ctx.fill();
        ctx.restore();
      }
    }

    // 5b. Active All-Time Record Horizontal Ceiling Line
    if (historicalLeader && showSotaCurve) {
      const recordY = getY(historicalLeader.score);
      ctx.save();
      ctx.strokeStyle = isDark
        ? 'rgba(245, 158, 11, 0.52)'
        : 'rgba(217, 119, 6, 0.45)';
      ctx.lineWidth = 1.25;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(padLeft, recordY);
      ctx.lineTo(padLeft + plotW, recordY);
      ctx.stroke();
      ctx.restore();
    }

    // 6. Vertical Playhead Line
    if (timelineEntries.length > 1) {
      ctx.save();
      ctx.strokeStyle = isDark
        ? 'rgba(148, 163, 184, 0.45)'
        : 'rgba(15, 23, 42, 0.28)';
      ctx.lineWidth = 1.25;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(playheadX, padTop - 8);
      ctx.lineTo(playheadX, padTop + plotH + pioneerReserve);
      ctx.stroke();
      ctx.restore();
    }

    // 7. Revealed Model Points
    const nextCoords: CanvasPointCoord[] = [];
    const labelCandidates: Array<{
      x: number;
      y: number;
      text: string;
      priority: number;
      color: string;
      isPioneer?: boolean;
      isLeader?: boolean;
    }> = [];

    for (let i = 0; i <= currentMaxIdx; i++) {
      const entry = timelineEntries[i];
      const cx = mapTimeToX(entry.timeNorm);
      if (cx < padLeft - 14 || cx > padLeft + plotW + 14) continue;
      const cy = entry.score !== null ? getY(entry.score) : pioneerY;
      nextCoords.push({ x: cx, y: cy, index: i, entry });

      // Pop-in age relative to playheadTimeNorm
      const distNorm = Math.max(0, playheadTimeNorm - entry.timeNorm);
      const age = Math.min(1, distNorm / 0.018 + 0.35);
      const popScale = age >= 1 ? 1 : 0.4 + 0.6 * (1 - Math.pow(1 - age, 3));

      const isCurrentLeader =
        entry.score !== null && historicalLeader?.model.id === entry.model.id;
      const isHovered = hoveredPoint?.entry.model.id === entry.model.id;
      const isNewest = i === currentMaxIdx && progress < 0.999;

      if (entry.score === null) {
        const radius = (isHovered || isNewest ? 7.5 : 5.5) * popScale;
        if (isHovered || isNewest) {
          ctx.beginPath();
          ctx.arc(cx, cy, radius + 4.5, 0, Math.PI * 2);
          ctx.fillStyle = isDark
            ? 'rgba(251, 191, 36, 0.25)'
            : 'rgba(217, 119, 6, 0.2)';
          ctx.fill();
        }
        drawDiamond(ctx, cx, cy, radius);
        ctx.fillStyle = pioneerColor;
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = isDark ? '#0f172a' : '#ffffff';
        ctx.stroke();

        const legacyText = entry.model.historicalLegacyBench
          ? `${entry.model.name} (${entry.model.historicalLegacyBench.label} ${entry.model.historicalLegacyBench.score}${entry.model.historicalLegacyBench.unit})`
          : entry.model.name;

        labelCandidates.push({
          x: cx,
          y: cy,
          text: legacyText,
          priority: isHovered ? 100 : isNewest ? 92 : 68,
          color: pioneerColor,
          isPioneer: true,
        });
        continue;
      }

      const dotColor = entry.model.isCustomLocal
        ? customColor
        : entry.model.license === 'Open-Weight'
        ? openColor
        : propColor;

      const baseRadius = entry.isRecordBreaker ? 6.5 : 5;
      const radius = (isHovered ? baseRadius + 2.5 : baseRadius) * popScale;

      if (isCurrentLeader || isHovered || isNewest) {
        const holdPulseExtra =
          isCurrentLeader && recordEndHoldPulse > 0
            ? Math.sin(recordEndHoldPulse * 0.45) * 2.2
            : 0;
        ctx.beginPath();
        ctx.arc(
          cx,
          cy,
          radius + (isCurrentLeader ? 5.5 + holdPulseExtra : 4),
          0,
          Math.PI * 2
        );
        ctx.fillStyle = isCurrentLeader
          ? isDark
            ? 'rgba(245, 158, 11, 0.28)'
            : 'rgba(245, 158, 11, 0.24)'
          : isDark
          ? 'rgba(96, 165, 250, 0.24)'
          : 'rgba(37, 99, 235, 0.18)';
        ctx.fill();
      }

      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fillStyle = dotColor;
      ctx.fill();
      ctx.lineWidth = isCurrentLeader ? 2 : 1.5;
      ctx.strokeStyle = isCurrentLeader
        ? '#f59e0b'
        : isDark
        ? '#0f172a'
        : '#ffffff';
      ctx.stroke();

      const priority = isHovered
        ? 100
        : isCurrentLeader
        ? 95
        : isNewest
        ? 88
        : entry.isRecordBreaker
        ? 78
        : entry.model.isHistoricalMilestone
        ? 55
        : entry.model.releaseDate >= '2026-01'
        ? 44
        : 34;

      labelCandidates.push({
        x: cx,
        y: cy,
        text: `${entry.model.name} (${entry.score.toFixed(metricConfig.decimals)}${metricConfig.unit === '%' ? '%' : ''})`,
        priority,
        color: isCurrentLeader
          ? isDark
            ? '#fbbf24'
            : '#b45309'
          : textMainColor,
        isLeader: isCurrentLeader,
      });
    }

    pointCoordsRef.current = nextCoords;

    // Non-overlapping labels
    labelCandidates.sort((a, b) => b.priority - a.priority);
    const placedBoxes: Array<{ x: number; y: number; w: number; h: number }> = [];
    if (recordHudBox) {
      placedBoxes.push({
        x: recordHudBox.x - 4,
        y: recordHudBox.y - 4,
        w: recordHudBox.w + 8,
        h: recordHudBox.h + 8,
      });
    }
    ctx.font = "600 11px 'DM Sans', sans-serif";
    ctx.textBaseline = 'middle';

    for (const cand of labelCandidates) {
      const tw = ctx.measureText(cand.text).width;
      const boxH = 16;

      const offsets = cand.isPioneer
        ? [
            { dx: -tw / 2, dy: -16 },
            { dx: 10, dy: -2 },
            { dx: -tw - 10, dy: -2 },
          ]
        : cand.isLeader && cand.x > padLeft + plotW * 0.62
        ? [
            { dx: -tw - 14, dy: 0 },
            { dx: -tw - 14, dy: 14 },
            { dx: -tw / 2, dy: -16 },
            { dx: -tw / 2, dy: 16 },
            { dx: 12, dy: 0 },
          ]
        : [
            { dx: -tw / 2, dy: -16 },
            { dx: -tw / 2, dy: 16 },
            { dx: 10, dy: -2 },
            { dx: -tw - 10, dy: -2 },
          ];

      for (const off of offsets) {
        const bx = Math.min(
          width - padRight - tw - 2,
          Math.max(padLeft + 2, cand.x + off.dx)
        );
        const by = cand.y + off.dy - boxH / 2;

        if (by < padTop - 10 || by + boxH > padTop + plotH + pioneerReserve) {
          continue;
        }

        const collides = placedBoxes.some(
          (p) =>
            bx < p.x + p.w + 6 &&
            bx + tw + 6 > p.x &&
            by < p.y + p.h + 4 &&
            by + boxH + 4 > p.y
        );

        if (!collides) {
          // Subtle leader connector tick from point to label box
          ctx.strokeStyle = cand.isLeader
            ? isDark
              ? 'rgba(251, 191, 36, 0.72)'
              : 'rgba(217, 119, 6, 0.62)'
            : isDark
            ? 'rgba(148, 163, 184, 0.32)'
            : 'rgba(100, 116, 139, 0.28)';
          ctx.lineWidth = cand.isLeader ? 1.4 : 1;
          ctx.beginPath();
          ctx.moveTo(cand.x, cand.y);
          ctx.lineTo(
            Math.min(bx + tw, Math.max(bx, cand.x)),
            by + boxH / 2
          );
          ctx.stroke();

          ctx.fillStyle = isDark
            ? 'rgba(15, 23, 42, 0.92)'
            : 'rgba(255, 255, 255, 0.96)';
          drawRoundedRect(ctx, bx - 4, by, tw + 8, boxH, 4);
          ctx.fill();

          ctx.strokeStyle = cand.isLeader
            ? isDark
              ? 'rgba(245, 158, 11, 0.75)'
              : 'rgba(217, 119, 6, 0.65)'
            : isDark
            ? 'rgba(51, 65, 85, 0.85)'
            : 'rgba(226, 232, 240, 0.95)';
          ctx.lineWidth = cand.isLeader ? 1.25 : 1;
          ctx.stroke();

          ctx.fillStyle = cand.color;
          ctx.textAlign = 'left';
          ctx.fillText(cand.text, bx, by + boxH / 2);

          placedBoxes.push({ x: bx - 4, y: by, w: tw + 8, h: boxH });
          break;
        }
      }
    }

    ctx.restore(); // end plot clip

    // On-canvas Record Storico Assoluto & Record Open-Weight HUD (visible in live playback, PNG, and exported WebM video)
    if (recordHudBox) {
      ctx.save();
      const { x: hx, y: hy, w: hw, h: hh } = recordHudBox;
      const unitSuffix =
        metricConfig.unit === '%' ? '%' : ` ${metricConfig.unit}`;

      ctx.fillStyle = isDark
        ? 'rgba(15, 23, 42, 0.84)'
        : 'rgba(255, 255, 255, 0.9)';
      drawRoundedRect(ctx, hx, hy, hw, hh, 8);
      ctx.fill();

      ctx.strokeStyle = historicalLeader
        ? isDark
          ? 'rgba(245, 158, 11, 0.42)'
          : 'rgba(217, 119, 6, 0.36)'
        : isDark
        ? 'rgba(51, 65, 85, 0.75)'
        : 'rgba(203, 213, 225, 0.9)';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Left gold accent bar
      ctx.fillStyle = '#f59e0b';
      drawRoundedRect(ctx, hx + 1, hy + 8, 3, historicalOpenLeader && hh >= 80 ? 38 : hh - 16, 2);
      ctx.fill();

      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.font = "700 9.5px 'JetBrains Mono', monospace";
      ctx.fillStyle = isDark ? '#fbbf24' : '#b45309';
      ctx.fillText('★ RECORD STORICO ASSOLUTO', hx + 12, hy + 8);

      if (historicalLeader) {
        const scoreStr = `${historicalLeader.score.toFixed(
          metricConfig.decimals
        )}${unitSuffix}`;
        ctx.font = "700 13px 'JetBrains Mono', monospace";
        const scoreW = ctx.measureText(scoreStr).width;

        ctx.fillStyle = isDark ? '#fbbf24' : '#b45309';
        ctx.textAlign = 'right';
        ctx.fillText(scoreStr, hx + hw - 11, hy + 22);

        // Truncate model name neatly if needed
        ctx.font = "700 13px 'DM Sans', sans-serif";
        const maxNameW = Math.max(80, hw - scoreW - 30);
        let displayName = historicalLeader.model.name;
        while (
          displayName.length > 4 &&
          ctx.measureText(displayName).width > maxNameW
        ) {
          displayName = `${displayName.slice(0, -2)}…`;
        }
        ctx.fillStyle = isDark ? '#f8fafc' : '#0f172a';
        ctx.textAlign = 'left';
        ctx.fillText(displayName, hx + 12, hy + 22);

        const deltaTxt =
          historicalLeader.recordDelta > 0
            ? ` · +${historicalLeader.recordDelta.toFixed(metricConfig.decimals)}${
                metricConfig.unit === '%' ? '%' : ''
              }`
            : '';
        const metaTxt = `${historicalLeader.model.provider} · ${formatShortMonthIt(
          historicalLeader.ym
        )}${deltaTxt}`;
        ctx.font = "500 10px 'JetBrains Mono', monospace";
        ctx.fillStyle = isDark ? '#94a3b8' : '#475569';
        ctx.fillText(metaTxt, hx + 12, hy + 39);
      } else {
        ctx.font = "600 11.5px 'DM Sans', sans-serif";
        ctx.fillStyle = isDark ? '#94a3b8' : '#64748b';
        ctx.fillText('Era Pionieri (2018–2021)', hx + 12, hy + 25);
        ctx.font = "500 9.5px 'JetBrains Mono', monospace";
        ctx.fillStyle = isDark ? '#64748b' : '#94a3b8';
        ctx.fillText('In attesa primi benchmark moderni', hx + 12, hy + 41);
      }

      if (historicalOpenLeader && hh >= 80) {
        ctx.strokeStyle = isDark
          ? 'rgba(51, 65, 85, 0.7)'
          : 'rgba(226, 232, 240, 0.9)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(hx + 10, hy + 56);
        ctx.lineTo(hx + hw - 10, hy + 56);
        ctx.stroke();

        const openScoreStr = `${historicalOpenLeader.score.toFixed(
          metricConfig.decimals
        )}${unitSuffix}`;
        ctx.font = "700 10.5px 'JetBrains Mono', monospace";
        const openScoreW = ctx.measureText(openScoreStr).width;
        ctx.fillStyle = isDark ? '#34d399' : '#059669';
        ctx.textAlign = 'right';
        ctx.fillText(openScoreStr, hx + hw - 11, hy + 64);

        ctx.textAlign = 'left';
        const openPrefix = 'OPEN: ';
        ctx.font = "700 9.5px 'JetBrains Mono', monospace";
        const prefixW = ctx.measureText(openPrefix).width;
        ctx.fillText(openPrefix, hx + 12, hy + 65);

        ctx.font = "600 10.5px 'DM Sans', sans-serif";
        const maxOpenNameW = Math.max(60, hw - openScoreW - prefixW - 28);
        let openName = historicalOpenLeader.model.name;
        while (
          openName.length > 4 &&
          ctx.measureText(openName).width > maxOpenNameW
        ) {
          openName = `${openName.slice(0, -2)}…`;
        }
        ctx.fillStyle = isDark ? '#e2e8f0' : '#1e293b';
        ctx.fillText(openName, hx + 12 + prefixW, hy + 64);
      }
      ctx.restore();
    }

    // Playhead Date Badge above top edge
    if (timelineEntries.length > 1) {
      const stamp = monthIndexToShortIt(playheadMonthIdx);
      ctx.font = "600 11px 'JetBrains Mono', monospace";
      const tw = ctx.measureText(stamp).width;
      const badgeW = tw + 14;
      const bx = Math.min(
        padLeft + plotW - badgeW / 2,
        Math.max(padLeft + badgeW / 2, playheadX)
      );
      ctx.fillStyle = isDark ? '#1e293b' : '#0f172a';
      drawRoundedRect(ctx, bx - badgeW / 2, 10, badgeW, 22, 5);
      ctx.fill();

      ctx.fillStyle = '#f8fafc';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(stamp, bx, 21);
    }

    // Active drag-to-zoom selection box overlay
    if (dragSelectPx) {
      const xStart = Math.max(padLeft, Math.min(dragSelectPx.startX, dragSelectPx.currentX));
      const xEnd = Math.min(padLeft + plotW, Math.max(dragSelectPx.startX, dragSelectPx.currentX));
      if (xEnd - xStart > 4) {
        ctx.fillStyle = 'rgba(37, 99, 235, 0.14)';
        ctx.fillRect(xStart, padTop, xEnd - xStart, plotH + pioneerReserve);
        ctx.strokeStyle = 'rgba(37, 99, 235, 0.75)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(xStart, padTop, xEnd - xStart, plotH + pioneerReserve);
      }
    }
  }, [
    canvasSize,
    isDark,
    timelineEntries,
    yDomain,
    metricConfig,
    progress,
    playheadTimeNorm,
    playheadMonthIdx,
    currentMaxIdx,
    showSotaCurve,
    showDensityBars,
    historicalLeader,
    historicalOpenLeader,
    hoveredPoint,
    hasAnyPioneerCheckpoints,
    zoomRange,
    minMonthIdx,
    maxMonthIdx,
    totalMonthsSpan,
    monthCounts,
    maxMonthDensity,
    dragSelectPx,
    yearStatsMap,
    recordEndHoldPulse,
  ]);

  // Pointer hit-testing + Drag-to-Zoom on proportional time axis
  const findNearestPoint = useCallback(
    (clientX: number, clientY: number): CanvasPointCoord | null => {
      const canvas = canvasRef.current;
      if (!canvas) return null;
      const rect = canvas.getBoundingClientRect();
      const px = clientX - rect.left;
      const py = clientY - rect.top;

      let closest: CanvasPointCoord | null = null;
      let minDist = 18;
      for (const pt of pointCoordsRef.current) {
        const dist = Math.hypot(pt.x - px, pt.y - py);
        if (dist < minDist) {
          minDist = dist;
          closest = pt;
        }
      }
      return closest;
    },
    []
  );

  const dragSelectRef = useRef<{ startX: number; currentX: number } | null>(null);
  const isDraggingSelect = dragSelectPx !== null;

  useEffect(() => {
    if (!isDraggingSelect) return;
    const onPointerMove = (e: PointerEvent) => {
      const canvas = canvasRef.current;
      const cur = dragSelectRef.current;
      if (!canvas || !cur) return;
      const rect = canvas.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const updated = { ...cur, currentX: px };
      dragSelectRef.current = updated;
      setDragSelectPx(updated);
    };
    const onPointerUp = () => {
      const finished = dragSelectRef.current;
      dragSelectRef.current = null;
      setDragSelectPx(null);
      if (!finished) return;
      const delta = Math.abs(finished.currentX - finished.startX);
      if (delta > 24) {
        suppressNextClickRef.current = true;
        const { padLeft, plotW } = plotBoundsRef.current;
        const [zStart, zEnd] = zoomRange;
        const zSpan = zEnd - zStart;
        const n1 = Math.min(
          1,
          Math.max(0, (Math.min(finished.startX, finished.currentX) - padLeft) / plotW)
        );
        const n2 = Math.min(
          1,
          Math.max(0, (Math.max(finished.startX, finished.currentX) - padLeft) / plotW)
        );
        const nextStart = zStart + n1 * zSpan;
        const nextEnd = zStart + n2 * zSpan;
        if (nextEnd - nextStart >= 0.04) {
          setZoomRange([nextStart, nextEnd]);
          setProgress(1);
          setIsPlaying(false);
        }
      }
    };
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };
  }, [isDraggingSelect, zoomRange]);

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.button !== 0 || timelineEntries.length < 2) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const initial = { startX: px, currentX: px };
    dragSelectRef.current = initial;
    setDragSelectPx(initial);
  };

  const handleCanvasMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (dragSelectPx) {
      if (hoveredPoint) setHoveredPoint(null);
      return;
    }
    const hit = findNearestPoint(e.clientX, e.clientY);
    if (hit) {
      setHoveredPoint({
        entry: hit.entry,
        x: hit.x,
        y: hit.y,
        canvasW: canvasSize.width,
        canvasH: canvasSize.height,
      });
    } else if (hoveredPoint) {
      setHoveredPoint(null);
    }
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (suppressNextClickRef.current) {
      suppressNextClickRef.current = false;
      return;
    }
    const hit = findNearestPoint(e.clientX, e.clientY);
    if (hit) {
      onSelectModelDetail(hit.entry.model);
    }
  };

  const handleApplyYearWindow = (startYear: number | null) => {
    if (startYear === null) {
      setZoomRange([0, 1]);
      return;
    }
    const targetM = startYear * 12;
    const tStart = Math.min(
      0.92,
      Math.max(0, (targetM - minMonthIdx) / totalMonthsSpan)
    );
    setZoomRange([tStart, 1]);
    setProgress(0);
    setIsPlaying(true);
  };

  const handleZoomIn = () => {
    const [zStart, zEnd] = zoomRange;
    const span = zEnd - zStart;
    if (span <= 0.08) return;
    // Zoom toward recent half where density is highest
    const nextStart = Math.min(zEnd - 0.08, zStart + span * 0.28);
    setZoomRange([nextStart, zEnd]);
  };

  const handleZoomOut = () => {
    const [zStart, zEnd] = zoomRange;
    const span = zEnd - zStart;
    const nextStart = Math.max(0, zStart - span * 0.35);
    const nextEnd = Math.min(1, zEnd + span * 0.15);
    setZoomRange([nextStart, nextEnd]);
  };

  const isZoomed = zoomRange[0] > 0.005 || zoomRange[1] < 0.995;

  // Fast-Start MP4 (H.264) video export with exact duration metadata (fallback to duration-patched WebM)
  const canRecordVideo = canExportTimelineVideo();
  const preferredVideoExt = supportsMp4Export() ? 'mp4' : 'webm';

  const handleExportVideo = async () => {
    const canvas = canvasRef.current;
    if (!canvas || !canRecordVideo || timelineEntries.length < 2 || isRecordingWebm) {
      return;
    }

    try {
      setHoveredPoint(null);
      setIsPlaying(false);
      setProgress(0);
      setIsRecordingWebm(true);
      setRecordingStatus(
        preferredVideoExt === 'mp4'
          ? 'Preparazione video MP4 (H.264) per social...'
          : 'Preparazione registrazione video...'
      );

      // Wait two frames so the canvas paints progress=0 cleanly before encoding frame 0
      await new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
      );

      const recorder = await startCanvasVideoRecording(
        canvas,
        isDark ? '#0f172a' : '#ffffff'
      );
      videoRecorderRef.current = recorder;
      setRecordingStatus(
        recorder.format === 'mp4'
          ? 'Registrazione MP4 (H.264) in corso...'
          : 'Registrazione WebM con durata certificata in corso...'
      );
      setIsPlaying(true);
    } catch {
      if (videoRecorderRef.current) {
        videoRecorderRef.current.abort();
        videoRecorderRef.current = null;
      }
      setIsRecordingWebm(false);
      setIsPlaying(false);
      setRecordingStatus('Esportazione video non supportata da questo browser.');
      window.setTimeout(() => setRecordingStatus(null), 4000);
    }
  };

  const handleExportTimelinePng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `aibenchmark-timeline-${selectedMetric}-${playheadMonthIdx}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setRecordingStatus('Immagine PNG ad alta risoluzione esportata.');
    window.setTimeout(() => setRecordingStatus(null), 3500);
  };

  const handleTogglePlay = () => {
    if (timelineEntries.length <= 1) return;
    if (progress >= 0.999) {
      setProgress(0);
      setIsPlaying(true);
    } else {
      setIsPlaying((prev) => !prev);
    }
  };

  const handleStartResize = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    resizeStartRef.current = {
      startY: e.clientY,
      startHeight: customChartHeight,
    };
    setIsResizingHeight(true);
  };

  const effectiveCanvasHeight = isFullscreen
    ? 'calc(100vh - 285px)'
    : `${customChartHeight}px`;

  return (
    <div className="space-y-4">
      {/* Top Timeline Header & Controls Bar */}
      <section className="studio-panel bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-xl p-4 sm:p-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onBackToDashboard}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Torna alla Dashboard</span>
              </button>
              <h1 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                Cronologia Video Proporzionale Modelli AI (2018–2026)
              </h1>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1.5">
              {metricConfig.description}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <div className="flex items-center gap-1.5">
              <label
                htmlFor="timeline-metric-select"
                className="text-xs font-medium text-slate-600 dark:text-slate-300"
              >
                Metrica:
              </label>
              <select
                id="timeline-metric-select"
                value={selectedMetric}
                onChange={(e) => {
                  setSelectedMetric(e.target.value as TimelineMetricOption);
                  setZoomRange([0, 1]);
                  setProgress(0);
                  setIsPlaying(true);
                }}
                className="px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
              >
                {TIMELINE_METRICS.map((m) => (
                  <option key={m.key} value={m.key}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-1.5">
              <label
                htmlFor="timeline-provider-select"
                className="text-xs font-medium text-slate-600 dark:text-slate-300"
              >
                Provider:
              </label>
              <select
                id="timeline-provider-select"
                value={providerScope}
                onChange={(e) => {
                  setProviderScope(e.target.value);
                  setZoomRange([0, 1]);
                  setProgress(0);
                  setIsPlaying(true);
                }}
                className="px-2.5 py-1.5 text-xs font-medium rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
              >
                <option value="all">Tutti ({timelineProviders.length})</option>
                {timelineProviders.map((prov) => (
                  <option key={prov} value={prov}>
                    {prov}
                  </option>
                ))}
              </select>
            </div>

            <div className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
              {(['all', 'Proprietario', 'Open-Weight'] as const).map((lic) => (
                <button
                  key={lic}
                  type="button"
                  onClick={() => {
                    setLicenseScope(lic);
                    setZoomRange([0, 1]);
                    setProgress(0);
                    setIsPlaying(true);
                  }}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    licenseScope === lic
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {lic === 'all' ? 'Tutti' : lic}
                </button>
              ))}
            </div>

            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  setUseDashboardFilters((v) => !v);
                  setZoomRange([0, 1]);
                  setProgress(0);
                  setIsPlaying(true);
                }}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  useDashboardFilters
                    ? 'bg-blue-50 dark:bg-blue-950/40 border-blue-300 dark:border-blue-800 text-blue-700 dark:text-blue-300'
                    : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                {useDashboardFilters
                  ? `Filtri Dashboard Attivi (${filteredModels.length})`
                  : 'Usa Filtri Dashboard'}
              </button>
            )}

            <button
              type="button"
              onClick={onToggleDark}
              aria-label={isDark ? 'Passa a tema chiaro' : 'Passa a tema scuro'}
              title={isDark ? 'Tema chiaro' : 'Tema scuro'}
              className="p-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-600 transition-colors cursor-pointer shrink-0"
            >
              {isDark ? (
                <Sun className="w-3.5 h-3.5 text-amber-400" />
              ) : (
                <Moon className="w-3.5 h-3.5 text-slate-700" />
              )}
            </button>
          </div>
        </div>
      </section>

      {/* Fullscreen Backdrop */}
      {isFullscreen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/70 backdrop-blur-xs"
          onClick={() => setIsFullscreen(false)}
          aria-hidden="true"
        />
      )}

      {/* Full-Width Expanded Animated Canvas Video Stage */}
      <section
        className={
          isFullscreen
            ? 'fixed inset-3 sm:inset-5 z-50 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-4 sm:p-6 flex flex-col shadow-2xl overflow-y-auto'
            : 'studio-panel w-full bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-xl p-4 sm:p-5 flex flex-col'
        }
      >
        {/* Live Story HUD + Time Range Zoom Presets */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-3.5 border-b border-slate-200 dark:border-slate-800">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 flex-1 text-xs">
            <div className="min-w-0">
              <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5" />
                <span>Periodo in Riproduzione</span>
              </span>
              <p className="text-sm sm:text-base font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100 mt-0.5 truncate">
                {monthIndexToFullIt(playheadMonthIdx)}
              </p>
              {(() => {
                const curYr = Math.floor(playheadMonthIdx / 12);
                const st = yearStatsMap.get(curYr);
                const unitTxt =
                  metricConfig.unit === '%' ? '%' : ` ${metricConfig.unit}`;
                return (
                  <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400 block truncate">
                    {st
                      ? `${curYr}: ${st.displayCount} ril.${
                          st.avgScore !== null && st.maxScore !== null
                            ? ` · Med ${st.avgScore.toFixed(
                                metricConfig.decimals
                              )}${unitTxt} · Max ${st.maxScore.toFixed(
                                metricConfig.decimals
                              )}${unitTxt}`
                            : ''
                        }`
                      : `${revealedEntries.length} / ${timelineEntries.length} modelli`}
                  </span>
                );
              })()}
            </div>

            <div className="min-w-0">
              <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <Trophy className="w-3.5 h-3.5 text-amber-500" />
                <span>Record Storico Assoluto</span>
              </span>
              {historicalLeader ? (
                <>
                  <button
                    type="button"
                    onClick={() => onSelectModelDetail(historicalLeader.model)}
                    className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 hover:text-blue-600 dark:hover:text-blue-400 mt-0.5 truncate block text-left w-full cursor-pointer"
                  >
                    {historicalLeader.model.name}
                  </button>
                  <span className="font-mono tabular-nums font-semibold text-amber-600 dark:text-amber-400 block truncate">
                    {historicalLeader.score.toFixed(metricConfig.decimals)}
                    {metricConfig.unit === '%' ? '%' : ` ${metricConfig.unit}`}
                    {' · '}
                    {historicalLeader.model.provider}
                    {' · '}
                    {formatShortMonthIt(historicalLeader.ym)}
                    {historicalLeader.recordDelta > 0
                      ? ` (+${historicalLeader.recordDelta.toFixed(
                          metricConfig.decimals
                        )}${metricConfig.unit === '%' ? '%' : ''})`
                      : ''}
                  </span>
                </>
              ) : (
                <p className="text-slate-500 dark:text-slate-400 mt-1">
                  Era Pionieri (2018–2021)
                </p>
              )}
            </div>

            <div className="min-w-0">
              <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <TrendingUp className="w-3.5 h-3.5 text-emerald-500" />
                <span>Record Open-Weight</span>
              </span>
              {historicalOpenLeader ? (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      onSelectModelDetail(historicalOpenLeader.model)
                    }
                    className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 hover:text-emerald-600 dark:hover:text-emerald-400 mt-0.5 truncate block text-left w-full cursor-pointer"
                  >
                    {historicalOpenLeader.model.name}
                  </button>
                  <span className="font-mono tabular-nums font-semibold text-emerald-600 dark:text-emerald-400 block truncate">
                    {historicalOpenLeader.score.toFixed(metricConfig.decimals)}
                    {metricConfig.unit === '%' ? '%' : ` ${metricConfig.unit}`}
                    {' · '}
                    {formatShortMonthIt(historicalOpenLeader.ym)}
                  </span>
                </>
              ) : (
                <p className="text-slate-400 mt-1">In attesa primi pesi aperti</p>
              )}
            </div>

            <div className="min-w-0">
              <span className="text-slate-500 dark:text-slate-400 block">
                Ultimo Modello Uscito
              </span>
              {currentFocusEntry ? (
                <>
                  <button
                    type="button"
                    onClick={() => onSelectModelDetail(currentFocusEntry.model)}
                    className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 hover:text-blue-600 dark:hover:text-blue-400 mt-0.5 truncate block text-left w-full cursor-pointer"
                  >
                    {currentFocusEntry.model.name}
                  </button>
                  <span className="font-mono tabular-nums text-slate-600 dark:text-slate-300">
                    {currentFocusEntry.score !== null ? (
                      <>
                        {currentFocusEntry.score.toFixed(metricConfig.decimals)}
                        {metricConfig.unit === '%'
                          ? '%'
                          : ` ${metricConfig.unit}`}
                        {currentFocusEntry.isRecordBreaker &&
                        currentFocusEntry.recordDelta > 0
                          ? ` · +${currentFocusEntry.recordDelta.toFixed(metricConfig.decimals)} record`
                          : ''}
                      </>
                    ) : currentFocusEntry.model.historicalLegacyBench ? (
                      `${currentFocusEntry.model.historicalLegacyBench.label}: ${currentFocusEntry.model.historicalLegacyBench.score}${currentFocusEntry.model.historicalLegacyBench.unit}`
                    ) : (
                      'Pietra miliare storica'
                    )}
                  </span>
                </>
              ) : (
                <p className="text-slate-400 mt-1">N/D</p>
              )}
            </div>
          </div>

          {/* Time Zoom Presets & Fullscreen Toggle */}
          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            <div className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg text-xs">
              <button
                type="button"
                onClick={() => handleApplyYearWindow(null)}
                className={`px-2 py-1 rounded-md font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  !isZoomed
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {Math.floor(minMonthIdx / 12)}–{Math.floor(maxMonthIdx / 12)}
              </button>
              {minMonthIdx < 2023 * 12 && (
                <button
                  type="button"
                  onClick={() => handleApplyYearWindow(2023)}
                  className="px-2 py-1 rounded-md font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 transition-colors whitespace-nowrap cursor-pointer"
                >
                  2023–{Math.floor(maxMonthIdx / 12)}
                </button>
              )}
              {minMonthIdx < 2025 * 12 && maxMonthIdx >= 2025 * 12 && (
                <button
                  type="button"
                  onClick={() => handleApplyYearWindow(2025)}
                  className="px-2 py-1 rounded-md font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 transition-colors whitespace-nowrap cursor-pointer"
                >
                  Zoom 2025–{Math.floor(maxMonthIdx / 12)}
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={handleZoomOut}
              disabled={!isZoomed}
              title="Allarga finestra temporale"
              aria-label="Allarga finestra temporale"
              className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer disabled:opacity-40"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleZoomIn}
              title="Zooma sugli anni più recenti"
              aria-label="Zooma sugli anni più recenti"
              className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => setIsFullscreen((f) => !f)}
              title={isFullscreen ? 'Esci da schermo intero (Esc)' : 'Espandi a schermo intero'}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isFullscreen ? (
                <>
                  <Minimize2 className="w-3.5 h-3.5" />
                  <span>Riduci</span>
                </>
              ) : (
                <>
                  <Maximize2 className="w-3.5 h-3.5" />
                  <span>Espandi</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Full-Width Expanded Canvas Viewport */}
        <div
          ref={containerRef}
          onDoubleClick={() => setZoomRange([0, 1])}
          style={{ height: effectiveCanvasHeight }}
          className="relative w-full mt-3 select-none"
        >
          {timelineEntries.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-6">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                Nessun modello disponibile con questa metrica nei filtri attuali.
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Seleziona Tutti o Media Benchmark per visualizzare l&apos;intera cronologia 2018–2026.
              </p>
            </div>
          ) : (
            <>
              <canvas
                ref={canvasRef}
                onPointerDown={handleCanvasPointerDown}
                onPointerLeave={() => {
                  if (!dragSelectPx) setHoveredPoint(null);
                }}
                onMouseMove={handleCanvasMouseMove}
                onClick={handleCanvasClick}
                className={`w-full h-full block ${
                  hoveredPoint
                    ? 'cursor-pointer'
                    : dragSelectPx
                    ? 'cursor-col-resize'
                    : 'cursor-crosshair'
                }`}
              />

              {/* Floating Interactive Tooltip */}
              {hoveredPoint && (
                <div
                  role="tooltip"
                  className="pointer-events-none absolute z-20 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg shadow-lg px-3.5 py-2.5 text-xs w-64"
                  style={{
                    left: `${Math.min(
                      Math.max(12, hoveredPoint.x + 14),
                      Math.max(12, hoveredPoint.canvasW - 268)
                    )}px`,
                    top: `${Math.min(
                      Math.max(12, hoveredPoint.y - 48),
                      Math.max(12, hoveredPoint.canvasH - 145)
                    )}px`,
                  }}
                >
                  <p className="font-bold text-slate-900 dark:text-slate-100 truncate">
                    {hoveredPoint.entry.model.name}
                  </p>
                  <p className="text-slate-500 dark:text-slate-400 mt-0.5">
                    {hoveredPoint.entry.model.provider} ·{' '}
                    {formatFullMonthIt(hoveredPoint.entry.ym)} ·{' '}
                    {hoveredPoint.entry.model.license}
                  </p>
                  {hoveredPoint.entry.model.historicalEraNote && (
                    <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-1.5 leading-snug">
                      {hoveredPoint.entry.model.historicalEraNote}
                    </p>
                  )}
                  <div className="mt-2 pt-1.5 border-t border-slate-100 dark:border-slate-800 flex items-baseline justify-between">
                    <span className="text-slate-600 dark:text-slate-300">
                      {hoveredPoint.entry.score !== null
                        ? `${metricConfig.shortLabel}${
                            selectedMetric === 'average'
                              ? ` (${hoveredPoint.entry.testCount}/6 test)`
                              : ''
                          }`
                        : hoveredPoint.entry.model.historicalLegacyBench
                        ? hoveredPoint.entry.model.historicalLegacyBench.label
                        : 'Pioniere AI'}
                    </span>
                    <span className="font-mono tabular-nums font-bold text-blue-600 dark:text-blue-400">
                      {hoveredPoint.entry.score !== null
                        ? `${hoveredPoint.entry.score.toFixed(metricConfig.decimals)}${
                            metricConfig.unit === '%'
                              ? '%'
                              : ` ${metricConfig.unit}`
                          }`
                        : hoveredPoint.entry.model.historicalLegacyBench
                        ? `${hoveredPoint.entry.model.historicalLegacyBench.score}${hoveredPoint.entry.model.historicalLegacyBench.unit}`
                        : 'Storico'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1">
                    Clicca sul punto per la scheda · Trascina sul grafico per zoomare
                  </p>
                </div>
              )}
            </>
          )}
        </div>

        {/* Bottom Resize Handle */}
        {!isFullscreen && (
          <div
            onPointerDown={handleStartResize}
            onDoubleClick={() => setCustomChartHeight(600)}
            title="Trascina con il mouse per ingrandire o ridurre l'altezza del grafico"
            className={`mt-2 py-1.5 flex items-center justify-center gap-2 rounded-md border border-dashed transition-colors cursor-ns-resize select-none text-xs ${
              isResizingHeight
                ? 'border-blue-500 bg-blue-50/60 dark:bg-blue-950/30 text-blue-600 dark:text-blue-400'
                : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 text-slate-400 dark:text-slate-500'
            }`}
          >
            <GripHorizontal className="w-4 h-4" />
            <span className="font-mono tabular-nums">
              {isResizingHeight
                ? `Altezza grafico: ${customChartHeight}px`
                : 'Trascina per ridimensionare · Trascina orizzontalmente sul grafico per zoomare un periodo (doppio clic reset)'}
            </span>
          </div>
        )}

        {/* Scrubber & Video Transport Controls */}
        <div className="pt-3 mt-2 border-t border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex items-center gap-3">
            <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap shrink-0">
              {monthIndexToShortIt(
                Math.round(minMonthIdx + activeStartNorm * totalMonthsSpan)
              )}
            </span>
            <input
              type="range"
              aria-label="Barra di avanzamento cronologico proporzionale"
              min={0}
              max={1000}
              step={1}
              value={Math.round(progress * 1000)}
              onChange={(e) => {
                setIsPlaying(false);
                setProgress(Number(e.target.value) / 1000);
              }}
              className="w-full accent-blue-600 cursor-pointer"
            />
            <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap shrink-0">
              {monthIndexToShortIt(
                Math.min(
                  maxMonthIdx,
                  Math.floor(minMonthIdx + activeEndNorm * totalMonthsSpan)
                )
              )}
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleTogglePlay}
                disabled={timelineEntries.length <= 1}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40"
              >
                {isPlaying ? (
                  <>
                    <Pause className="w-3.5 h-3.5" />
                    <span>Pausa</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5" />
                    <span>{progress >= 0.999 ? 'Riguarda' : 'Riproduci'}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setProgress(0);
                  setIsPlaying(true);
                }}
                title="Ricomincia dall'inizio"
                aria-label="Ricomincia dall'inizio"
                className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={() => handleStep(-1)}
                title="Modello precedente (Freccia Sinistra)"
                aria-label="Modello precedente"
                className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                <SkipBack className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={() => handleStep(1)}
                title="Modello successivo (Freccia Destra)"
                aria-label="Modello successivo"
                className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                <SkipForward className="w-3.5 h-3.5" />
              </button>

              <div className="inline-flex items-center gap-0.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
                {[0.5, 1, 2, 4].map((spd) => (
                  <button
                    key={spd}
                    type="button"
                    onClick={() => setSpeedMultiplier(spd)}
                    className={`px-2 py-1 text-xs font-mono tabular-nums font-medium rounded-md transition-colors cursor-pointer ${
                      speedMultiplier === spd
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {spd}x
                  </button>
                ))}
              </div>

              <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300 pl-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showSotaCurve}
                  onChange={(e) => setShowSotaCurve(e.target.checked)}
                  className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                <span>Curva Record SOTA</span>
              </label>

              <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300 pl-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showDensityBars}
                  onChange={(e) => setShowDensityBars(e.target.checked)}
                  className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                <span>Densità Uscite/Mese</span>
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs">
              <div className="flex items-center gap-3 text-slate-600 dark:text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-blue-600 inline-block" />
                  Proprietario
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 inline-block" />
                  Open-Weight
                </span>
                {hasAnyPioneerCheckpoints && (
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2 h-2 rotate-45 bg-amber-500 inline-block" />
                    Pionieri Pre-Suite
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={timelineEntries.length < 1}
                  onClick={handleExportTimelinePng}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                >
                  <Camera className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                  <span>Salva PNG</span>
                </button>

                {canRecordVideo && (
                  <button
                    type="button"
                    disabled={isRecordingWebm || timelineEntries.length < 2}
                    onClick={handleExportVideo}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                  >
                    <Video className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                    <span>
                      {isRecordingWebm
                        ? 'Registrazione Video...'
                        : `Esporta Video (.${preferredVideoExt})`}
                    </span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {recordingStatus && (
            <p className="text-xs text-blue-600 dark:text-blue-400 font-medium">
              {recordingStatus}
            </p>
          )}
        </div>
      </section>

      {/* Spacious 2-Column Live Standings & Chronological Release Feed below the wide stage */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
        <section className="studio-panel bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-xl p-4 sm:p-5">
          <div className="flex items-baseline justify-between pb-2.5 border-b border-slate-200 dark:border-slate-800">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Top 8 al {monthIndexToFullIt(playheadMonthIdx)}
            </h2>
            <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
              {metricConfig.shortLabel}
            </span>
          </div>

          <div className="mt-3 space-y-2.5">
            {topRankAtMoment.length === 0 ? (
              <div className="py-3 text-xs space-y-1.5">
                <p className="font-semibold text-amber-600 dark:text-amber-400">
                  Capitolo 1 · Era dei Pionieri (2018–2021)
                </p>
                <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                  {currentFocusEntry?.model.historicalEraNote ??
                    'I primi modelli GPT-1, GPT-2, GPT-3 e Codex posano le basi prima dell’introduzione delle suite comparabili moderne.'}
                </p>
              </div>
            ) : (
              topRankAtMoment.map((entry, idx) => {
                const pctFill =
                  ((entry.score - yDomain.min) /
                    Math.max(1, yDomain.max - yDomain.min)) *
                  100;
                const barWidth = Math.min(100, Math.max(8, pctFill));
                const isOpen = entry.model.license === 'Open-Weight';
                return (
                  <button
                    key={entry.model.id}
                    type="button"
                    onClick={() => onSelectModelDetail(entry.model)}
                    className="w-full text-left group cursor-pointer block"
                  >
                    <div className="flex items-baseline justify-between gap-2 text-xs">
                      <span className="font-medium text-slate-800 dark:text-slate-200 group-hover:text-blue-600 dark:group-hover:text-blue-400 truncate">
                        <span className="font-mono tabular-nums text-slate-400 mr-1.5">
                          {idx + 1}.
                        </span>
                        {entry.model.name}
                        <span className="ml-2 text-[11px] font-normal text-slate-400">
                          {formatShortMonthIt(entry.ym)}
                        </span>
                      </span>
                      <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100 shrink-0">
                        {entry.score.toFixed(metricConfig.decimals)}
                        {metricConfig.unit === '%'
                          ? '%'
                          : ` ${metricConfig.unit}`}
                      </span>
                    </div>
                    <div className="mt-1 h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-150 ${
                          idx === 0
                            ? 'bg-amber-500'
                            : isOpen
                            ? 'bg-emerald-500'
                            : 'bg-blue-600'
                        }`}
                        style={{ width: `${barWidth}%` }}
                      />
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </section>

        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 flex flex-col">
          <div className="flex items-baseline justify-between pb-2.5 border-b border-slate-200 dark:border-slate-800">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Uscite Rivelate nel Periodo
            </h2>
            <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
              {monthCounts.get(playheadMonthIdx)
                ? `${monthCounts.get(playheadMonthIdx)} modelli in ${monthIndexToShortIt(playheadMonthIdx)}`
                : 'Più recenti in cima'}
            </span>
          </div>

          <div className="mt-2.5 space-y-1 max-h-[260px] overflow-y-auto pr-1">
            {recentDrops.map((entry) => (
              <button
                key={entry.model.id}
                type="button"
                onClick={() => onSelectModelDetail(entry.model)}
                className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors text-left cursor-pointer group"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 group-hover:text-blue-600 dark:group-hover:text-blue-400 truncate">
                      {entry.model.name}
                    </span>
                    <ExternalLink className="w-3 h-3 text-slate-400 opacity-0 group-hover:opacity-100 shrink-0" />
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {formatShortMonthIt(entry.ym)} · {entry.model.provider}
                    {entry.isRecordBreaker
                      ? ' · Nuovo Record'
                      : entry.isPioneerCheckpoint
                      ? ' · Pioniere AI'
                      : ''}
                  </p>
                </div>
                <span
                  className={`font-mono tabular-nums text-xs font-semibold shrink-0 ${
                    entry.isRecordBreaker || entry.isPioneerCheckpoint
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {entry.score !== null
                    ? `${entry.score.toFixed(metricConfig.decimals)}${
                        metricConfig.unit === '%' ? '%' : ''
                      }`
                    : entry.model.historicalLegacyBench
                    ? `${entry.model.historicalLegacyBench.label} ${entry.model.historicalLegacyBench.score}${entry.model.historicalLegacyBench.unit}`
                    : '—'}
                </span>
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
