import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import {
  Chart as ChartJS,
  RadialLinearScale,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Filler,
  Tooltip,
  Legend,
  ChartOptions,
  Plugin,
} from 'chart.js';
import zoomPlugin from 'chartjs-plugin-zoom';
import { Radar, Bar, Scatter } from 'react-chartjs-2';
import {
  X,
  Plus,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Maximize2,
  Minimize2,
  MousePointerClick,
  Move,
  GripHorizontal,
  Camera,
} from 'lucide-react';
import {
  AIModelBenchmark,
  FilterPreferences,
  MetricDefinition,
  MetricKey,
} from '../types/benchmark';
import { METRIC_DEFINITIONS } from '../services/benchmarkApi';

ChartJS.register(
  RadialLinearScale,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Filler,
  Tooltip,
  Legend,
  zoomPlugin
);

export const MODEL_PALETTE = [
  { border: '#2563eb', bg: 'rgba(37, 99, 235, 0.14)', point: '#3b82f6' },
  { border: '#059669', bg: 'rgba(5, 150, 105, 0.14)', point: '#10b981' },
  { border: '#d97706', bg: 'rgba(217, 119, 6, 0.14)', point: '#f59e0b' },
  { border: '#dc2626', bg: 'rgba(220, 38, 38, 0.14)', point: '#ef4444' },
  { border: '#0891b2', bg: 'rgba(8, 145, 178, 0.14)', point: '#06b6d4' },
  { border: '#7c3aed', bg: 'rgba(124, 58, 237, 0.14)', point: '#8b5cf6' },
];

interface BenchmarkChartsProps {
  models: AIModelBenchmark[];
  preferences: FilterPreferences;
  onUpdatePreferences: (partial: Partial<FilterPreferences>) => void;
  onToggleCompareModel: (modelId: string) => void;
  onSelectModelDetail: (model: AIModelBenchmark) => void;
  isDark: boolean;
}

export const BenchmarkCharts: React.FC<BenchmarkChartsProps> = ({
  models,
  preferences,
  onUpdatePreferences,
  onToggleCompareModel,
  onSelectModelDetail,
  isDark,
}) => {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [customChartHeight, setCustomChartHeight] = useState<number>(490);
  const [isResizingHeight, setIsResizingHeight] = useState(false);
  const [mouseInteractionMode, setMouseInteractionMode] = useState<'zoom' | 'pan'>('zoom');
  const [wheelZoomAlwaysOn, setWheelZoomAlwaysOn] = useState(false);
  const [isZoomed, setIsZoomed] = useState(false);
  const [radarZoomBoost, setRadarZoomBoost] = useState(0);

  const radarChartRef = useRef<any>(null);
  const barChartRef = useRef<any>(null);
  const scatterChartRef = useRef<any>(null);
  const resizeStartRef = useRef<{ startY: number; startHeight: number } | null>(null);

  // Escape closes fullscreen mode
  useEffect(() => {
    if (!isFullscreen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsFullscreen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isFullscreen]);

  // Mouse drag resize handler for the bottom edge of the chart container
  useEffect(() => {
    if (!isResizingHeight) return;
    const onPointerMove = (e: PointerEvent) => {
      if (!resizeStartRef.current) return;
      const deltaY = e.clientY - resizeStartRef.current.startY;
      const nextHeight = Math.min(
        920,
        Math.max(360, resizeStartRef.current.startHeight + deltaY)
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

  const handleStartResize = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    resizeStartRef.current = {
      startY: e.clientY,
      startHeight: customChartHeight,
    };
    setIsResizingHeight(true);
  };

  const radarMetrics = useMemo(
    () =>
      METRIC_DEFINITIONS.filter(
        (m) => m.isRadarMetric && preferences.visibleMetrics.includes(m.key)
      ),
    [preferences.visibleMetrics]
  );

  const effectiveRadarMetrics = useMemo(
    () =>
      radarMetrics.length >= 3
        ? radarMetrics
        : METRIC_DEFINITIONS.filter((m) => m.isRadarMetric),
    [radarMetrics]
  );

  const benchmarkedModels = useMemo(
    () =>
      models.filter(
        (m) =>
          m.mmluPro !== null ||
          m.gpqaDiamond !== null ||
          m.sweBench !== null ||
          m.arenaElo !== null
      ),
    [models]
  );

  const comparedModels = useMemo(() => {
    const anyRadarCapable = models.filter(
      (m) =>
        effectiveRadarMetrics.filter((rm) => m[rm.key] !== null).length >= 1
    );
    const fullRadarCapable = anyRadarCapable.filter(
      (m) =>
        effectiveRadarMetrics.filter((rm) => m[rm.key] !== null).length >= 3
    );
    // Respect every model explicitly picked by the user as long as it has at least 1 radar metric
    const selected = anyRadarCapable.filter((m) =>
      preferences.comparedModelIds.includes(m.id)
    );
    if (selected.length > 0) return selected.slice(0, 6);
    const fallbackPool =
      fullRadarCapable.length > 0
        ? fullRadarCapable
        : anyRadarCapable.length > 0
        ? anyRadarCapable
        : models;
    return fallbackPool.slice(0, 5);
  }, [models, preferences.comparedModelIds, effectiveRadarMetrics]);

  const uncomparedModels = useMemo(
    () =>
      benchmarkedModels.filter(
        (m) =>
          !comparedModels.some((c) => c.id === m.id) &&
          effectiveRadarMetrics.some((rm) => m[rm.key] !== null)
      ),
    [benchmarkedModels, comparedModels, effectiveRadarMetrics]
  );

  const activeBarMetricDef: MetricDefinition = useMemo(
    () =>
      METRIC_DEFINITIONS.find((d) => d.key === preferences.barChartMetric) ||
      METRIC_DEFINITIONS[0],
    [preferences.barChartMetric]
  );

  const paretoXDef: MetricDefinition = useMemo(
    () =>
      METRIC_DEFINITIONS.find((d) => d.key === preferences.paretoXMetric) ||
      METRIC_DEFINITIONS.find((d) => d.key === 'costPer1M')!,
    [preferences.paretoXMetric]
  );

  const paretoYDef: MetricDefinition = useMemo(
    () =>
      METRIC_DEFINITIONS.find((d) => d.key === preferences.paretoYMetric) ||
      METRIC_DEFINITIONS[0],
    [preferences.paretoYMetric]
  );

  const handleExportPng = useCallback(() => {
    const activeInstance =
      preferences.activeChartTab === 'radar'
        ? radarChartRef.current
        : preferences.activeChartTab === 'bar'
        ? barChartRef.current
        : scatterChartRef.current;
    const srcCanvas: HTMLCanvasElement | undefined = activeInstance?.canvas;
    if (!srcCanvas) return;

    const exportCanvas = document.createElement('canvas');
    const pad = 32;
    const headerH = 40;
    exportCanvas.width = srcCanvas.width + pad * 2;
    exportCanvas.height = srcCanvas.height + pad * 2 + headerH;
    const ctx = exportCanvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = isDark ? '#0f172a' : '#ffffff';
    ctx.fillRect(0, 0, exportCanvas.width, exportCanvas.height);

    ctx.font = "bold 18px 'Plus Jakarta Sans', sans-serif";
    ctx.fillStyle = isDark ? '#f8fafc' : '#0f172a';
    ctx.fillText(
      `AIBenchmark Atlas · ${
        preferences.activeChartTab === 'radar'
          ? 'Confronto Multi-Dimensionale Radar'
          : preferences.activeChartTab === 'bar'
          ? `Classifica ${activeBarMetricDef.label}`
          : `Frontiera Qualità / Costo (${paretoYDef.shortLabel} vs ${paretoXDef.shortLabel})`
      }`,
      pad,
      pad + 14
    );

    ctx.drawImage(srcCanvas, pad, pad + headerH);

    const url = exportCanvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.href = url;
    link.download = `aibenchmark-atlas-${preferences.activeChartTab}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }, [
    preferences.activeChartTab,
    isDark,
    activeBarMetricDef.label,
    paretoXDef.shortLabel,
    paretoYDef.shortLabel,
  ]);

  const gridColor = isDark
    ? 'rgba(148, 163, 184, 0.14)'
    : 'rgba(15, 23, 42, 0.08)';
  const textColor = isDark ? '#e2e8f0' : '#334155';
  const mutedTextColor = isDark ? '#94a3b8' : '#64748b';
  const tooltipBg = isDark ? '#0f172a' : '#ffffff';
  const tooltipText = isDark ? '#f8fafc' : '#0f172a';
  const tooltipBorder = isDark ? '#334155' : '#e2e8f0';

  const getMetricValue = (
    model: AIModelBenchmark,
    key: MetricKey
  ): number | null => {
    if (key === 'contextWindow') return Math.round(model.contextWindow / 1000);
    const val = model[key];
    return typeof val === 'number' && !Number.isNaN(val) ? val : null;
  };

  // Base radar minimum + user mouse zoom boost
  const baseRadarMin = useMemo(() => {
    if (comparedModels.length === 0) return 60;
    let lowest = 100;
    for (const m of comparedModels) {
      for (const metric of effectiveRadarMetrics) {
        const v = getMetricValue(m, metric.key);
        if (v !== null && v < lowest) lowest = v;
      }
    }
    return Math.max(0, Math.floor((lowest - 6) / 10) * 10);
  }, [comparedModels, effectiveRadarMetrics]);

  const radarMinScale = useMemo(
    () => Math.min(90, Math.max(0, baseRadarMin + radarZoomBoost)),
    [baseRadarMin, radarZoomBoost]
  );

  const handleZoomIn = useCallback(() => {
    if (preferences.activeChartTab === 'radar') {
      setRadarZoomBoost((prev) => Math.min(90 - baseRadarMin, prev + 5));
    } else if (preferences.activeChartTab === 'bar') {
      barChartRef.current?.zoom(1.22);
      setIsZoomed(true);
    } else {
      scatterChartRef.current?.zoom(1.25);
      setIsZoomed(true);
    }
  }, [preferences.activeChartTab, baseRadarMin]);

  const handleZoomOut = useCallback(() => {
    if (preferences.activeChartTab === 'radar') {
      setRadarZoomBoost((prev) => Math.max(-baseRadarMin, prev - 5));
    } else if (preferences.activeChartTab === 'bar') {
      barChartRef.current?.zoom(0.82);
    } else {
      scatterChartRef.current?.zoom(0.8);
    }
  }, [preferences.activeChartTab, baseRadarMin]);

  const handleResetZoom = useCallback(() => {
    if (preferences.activeChartTab === 'radar') {
      setRadarZoomBoost(0);
    } else if (preferences.activeChartTab === 'bar') {
      barChartRef.current?.resetZoom();
    } else {
      scatterChartRef.current?.resetZoom();
    }
    setIsZoomed(false);
  }, [preferences.activeChartTab]);

  // Reset zoom state when switching tabs
  const handleSwitchTab = (tab: 'radar' | 'bar' | 'pareto') => {
    setIsZoomed(false);
    setRadarZoomBoost(0);
    onUpdatePreferences({ activeChartTab: tab });
  };

  // Mouse wheel zoom over Radar canvas (active when wheelZoomAlwaysOn, fullscreen, or Ctrl key pressed)
  const handleRadarWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (preferences.activeChartTab !== 'radar') return;
    if (!wheelZoomAlwaysOn && !isFullscreen && !e.ctrlKey) return;
    e.preventDefault();
    if (e.deltaY < 0) {
      setRadarZoomBoost((prev) => Math.min(90 - baseRadarMin, prev + 5));
    } else {
      setRadarZoomBoost((prev) => Math.max(-baseRadarMin, prev - 5));
    }
  };

  // Quick comparison presets
  const applyComparePreset = (preset: 'top5' | 'open' | 'coding') => {
    let picked: AIModelBenchmark[] = [];
    if (preset === 'top5') {
      picked = [...benchmarkedModels]
        .filter((m) => m.arenaElo !== null)
        .sort((a, b) => (b.arenaElo ?? 0) - (a.arenaElo ?? 0))
        .slice(0, 5);
    } else if (preset === 'open') {
      picked = benchmarkedModels
        .filter((m) => m.license === 'Open-Weight' && m.arenaElo !== null)
        .sort((a, b) => (b.arenaElo ?? 0) - (a.arenaElo ?? 0))
        .slice(0, 5);
    } else if (preset === 'coding') {
      picked = [...benchmarkedModels]
        .filter((m) => m.sweBench !== null)
        .sort((a, b) => (b.sweBench ?? 0) - (a.sweBench ?? 0))
        .slice(0, 5);
    }
    if (picked.length > 0) {
      onUpdatePreferences({ comparedModelIds: picked.map((m) => m.id) });
    }
  };

  // 1. Radar Chart Data & Options
  const radarData = useMemo(() => {
    return {
      labels: effectiveRadarMetrics.map((m) => m.shortLabel),
      datasets: comparedModels.map((model, idx) => {
        const palette = MODEL_PALETTE[idx % MODEL_PALETTE.length];
        return {
          label: model.name,
          data: effectiveRadarMetrics.map((m) => getMetricValue(model, m.key)),
          spanGaps: true,
          backgroundColor: palette.bg,
          borderColor: palette.border,
          pointBackgroundColor: palette.point,
          pointBorderColor: isDark ? '#0f172a' : '#ffffff',
          pointHoverBackgroundColor: '#ffffff',
          pointHoverBorderColor: palette.border,
          borderWidth: 2,
          pointRadius: 3.5,
          pointHoverRadius: 6,
        };
      }),
    };
  }, [comparedModels, effectiveRadarMetrics, isDark]);

  const radarOptions: ChartOptions<'radar'> = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'bottom',
          labels: {
            color: textColor,
            boxWidth: 10,
            boxHeight: 10,
            usePointStyle: true,
            pointStyle: 'circle',
            padding: 18,
            font: {
              family: "'DM Sans', sans-serif",
              size: 12,
              weight: 500,
            },
          },
        },
        tooltip: {
          backgroundColor: tooltipBg,
          titleColor: tooltipText,
          bodyColor: tooltipText,
          borderColor: tooltipBorder,
          borderWidth: 1,
          padding: 12,
          cornerRadius: 8,
          callbacks: {
            label: (ctx) => {
              const model = comparedModels[ctx.datasetIndex];
              const metric = effectiveRadarMetrics[ctx.dataIndex];
              const rawVal =
                model && metric ? getMetricValue(model, metric.key) : null;
              return rawVal !== null
                ? ` ${ctx.dataset.label}: ${rawVal.toFixed(1)}%`
                : ` ${ctx.dataset.label}: N/D`;
            },
          },
        },
      },
      scales: {
        r: {
          min: radarMinScale,
          max: 100,
          beginAtZero: false,
          angleLines: { color: gridColor },
          grid: { color: gridColor },
          pointLabels: {
            color: textColor,
            padding: 10,
            font: {
              family: "'Plus Jakarta Sans', sans-serif",
              size: 12,
              weight: 600,
            },
          },
          ticks: {
            stepSize: radarMinScale >= 75 ? 5 : 10,
            color: mutedTextColor,
            backdropColor: 'transparent',
            font: {
              family: "'JetBrains Mono', monospace",
              size: 10,
            },
          },
        },
      },
    }),
    [
      comparedModels,
      effectiveRadarMetrics,
      gridColor,
      mutedTextColor,
      radarMinScale,
      textColor,
      tooltipBg,
      tooltipBorder,
      tooltipText,
    ]
  );

  // 2. Bar Chart Data & Options (cap at top 40 models to keep chart readable while showing full frontier lineup)
  const sortedBarModels = useMemo(() => {
    const valid = models.filter(
      (m) => getMetricValue(m, activeBarMetricDef.key) !== null
    );
    valid.sort((a, b) => {
      const valA = getMetricValue(a, activeBarMetricDef.key) ?? 0;
      const valB = getMetricValue(b, activeBarMetricDef.key) ?? 0;
      return activeBarMetricDef.higherIsBetter ? valB - valA : valA - valB;
    });
    return valid.slice(0, 40);
  }, [models, activeBarMetricDef]);

  const barData = useMemo(() => {
    return {
      labels: sortedBarModels.map((m, idx) => `${String(idx + 1).padStart(2, '0')} · ${m.name}`),
      datasets: [
        {
          label: `${activeBarMetricDef.shortLabel} (${activeBarMetricDef.unit})`,
          data: sortedBarModels.map(
            (m) => getMetricValue(m, activeBarMetricDef.key) ?? 0
          ),
          backgroundColor: sortedBarModels.map((m, idx) =>
            idx === 0
              ? isDark
                ? 'rgba(245, 158, 11, 0.85)'
                : 'rgba(217, 119, 6, 0.85)'
              : m.license === 'Open-Weight'
              ? isDark
                ? 'rgba(16, 185, 129, 0.72)'
                : 'rgba(5, 150, 105, 0.75)'
              : isDark
              ? 'rgba(59, 130, 246, 0.74)'
              : 'rgba(37, 99, 235, 0.76)'
          ),
          borderColor: sortedBarModels.map((m, idx) =>
            idx === 0
              ? '#f59e0b'
              : m.license === 'Open-Weight'
              ? '#10b981'
              : '#3b82f6'
          ),
          borderWidth: 1,
          borderRadius: 4,
          barPercentage: 0.72,
        },
      ],
    };
  }, [sortedBarModels, activeBarMetricDef, isDark]);

  const barValueLabelsPlugin: Plugin<'bar'> = useMemo(
    () => ({
      id: 'barValueLabels',
      afterDatasetsDraw(chart) {
        const { ctx, chartArea } = chart;
        if (!chartArea) return;
        const meta = chart.getDatasetMeta(0);
        if (!meta || meta.hidden) return;

        ctx.save();
        ctx.font = "600 10.5px 'JetBrains Mono', monospace";
        ctx.textBaseline = 'middle';
        ctx.textAlign = 'left';

        meta.data.forEach((barElem, idx) => {
          const rawVal = chart.data.datasets[0]?.data[idx];
          if (typeof rawVal !== 'number') return;
          if (barElem.y < chartArea.top || barElem.y > chartArea.bottom) return;

          const txt =
            activeBarMetricDef.key === 'costPer1M'
              ? `$${rawVal.toFixed(activeBarMetricDef.decimals)}`
              : activeBarMetricDef.unit === '%'
              ? `${rawVal.toFixed(activeBarMetricDef.decimals)}%`
              : `${rawVal.toFixed(activeBarMetricDef.decimals)}`;

          const drawX = Math.min(chartArea.right - 2, barElem.x + 6);
          ctx.fillStyle =
            idx === 0
              ? isDark
                ? '#fbbf24'
                : '#b45309'
              : isDark
              ? '#cbd5e1'
              : '#334155';
          ctx.fillText(txt, drawX, barElem.y);
        });
        ctx.restore();
      },
    }),
    [activeBarMetricDef, isDark]
  );

  const barOptions: ChartOptions<'bar'> = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      indexAxis: 'y' as const,
      layout: {
        padding: {
          right: 52,
        },
      },
      onClick: (_evt, elements) => {
        if (elements.length > 0) {
          const idx = elements[0].index;
          const clicked = sortedBarModels[idx];
          if (clicked) onSelectModelDetail(clicked);
        }
      },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: tooltipBg,
          titleColor: tooltipText,
          bodyColor: tooltipText,
          borderColor: tooltipBorder,
          borderWidth: 1,
          padding: 12,
          cornerRadius: 8,
          callbacks: {
            label: (ctx) => {
              const val = Number(ctx.raw).toFixed(activeBarMetricDef.decimals);
              return ` ${activeBarMetricDef.shortLabel}: ${val} ${activeBarMetricDef.unit}`;
            },
            afterLabel: () => ' Clicca sulla barra per aprire la scheda tecnica',
          },
        },
        zoom: {
          pan: {
            enabled: true,
            mode: 'x',
            modifierKey: mouseInteractionMode === 'pan' ? undefined : 'shift',
            onPanComplete: () => setIsZoomed(true),
          },
          zoom: {
            wheel: {
              enabled: true,
              speed: 0.1,
              modifierKey: wheelZoomAlwaysOn || isFullscreen ? null : 'ctrl',
            },
            pinch: { enabled: true },
            drag: {
              enabled: mouseInteractionMode === 'zoom',
              backgroundColor: 'rgba(37, 99, 235, 0.14)',
              borderColor: 'rgba(37, 99, 235, 0.75)',
              borderWidth: 1,
              threshold: 12,
            },
            mode: 'x',
            onZoomComplete: () => setIsZoomed(true),
          },
        },
      },
      scales: {
        x: {
          min:
            activeBarMetricDef.key === 'arenaElo' && sortedBarModels.length > 0
              ? Math.max(
                  1000,
                  Math.floor(
                    (Math.min(
                      ...sortedBarModels.map(
                        (m) => getMetricValue(m, 'arenaElo') ?? 1300
                      )
                    ) -
                      25) /
                      20
                  ) * 20
                )
              : activeBarMetricDef.unit === '%' && sortedBarModels.length > 0
              ? Math.max(
                  0,
                  Math.floor(
                    (Math.min(
                      ...sortedBarModels.map(
                        (m) => getMetricValue(m, activeBarMetricDef.key) ?? 100
                      )
                    ) -
                      5) /
                      10
                  ) * 10
                )
              : undefined,
          grid: { color: gridColor },
          ticks: {
            color: mutedTextColor,
            font: {
              family: "'JetBrains Mono', monospace",
              size: 11,
            },
          },
          title: {
            display: true,
            text: `${activeBarMetricDef.label} (${activeBarMetricDef.unit})`,
            color: textColor,
            font: {
              family: "'DM Sans', sans-serif",
              size: 12,
              weight: 600,
            },
          },
        },
        y: {
          grid: { display: false },
          ticks: {
            color: textColor,
            font: {
              family: "'DM Sans', sans-serif",
              size: 12,
              weight: 500,
            },
          },
        },
      },
    }),
    [
      activeBarMetricDef,
      gridColor,
      isFullscreen,
      mouseInteractionMode,
      mutedTextColor,
      onSelectModelDetail,
      sortedBarModels,
      textColor,
      tooltipBg,
      tooltipBorder,
      tooltipText,
      wheelZoomAlwaysOn,
    ]
  );

  // 3. Pareto Scatter Chart Data, Labels Plugin & Options
  const scatterData = useMemo(() => {
    const validScatter = models.filter(
      (m) =>
        getMetricValue(m, paretoXDef.key) !== null &&
        getMetricValue(m, paretoYDef.key) !== null
    );
    const openWeightModels = validScatter.filter(
      (m) => m.license === 'Open-Weight'
    );
    const proprietaryModels = validScatter.filter(
      (m) => m.license === 'Proprietario'
    );

    const toPoint = (m: AIModelBenchmark) => ({
      x: getMetricValue(m, paretoXDef.key) ?? 0,
      y: getMetricValue(m, paretoYDef.key) ?? 0,
      modelName: m.name,
      shortName: m.name.replace(/\s*\([^)]*\)/g, ''),
      provider: m.provider,
      throughput: m.throughput,
      modelObj: m,
    });

    return {
      datasets: [
        {
          label: 'Open-Weight (Open Source)',
          data: openWeightModels.map(toPoint),
          backgroundColor: 'rgba(16, 185, 129, 0.78)',
          borderColor: '#059669',
          borderWidth: 2,
          pointRadius: 7,
          pointHoverRadius: 10,
        },
        {
          label: 'Proprietario (API Cloud)',
          data: proprietaryModels.map(toPoint),
          backgroundColor: 'rgba(37, 99, 235, 0.78)',
          borderColor: '#2563eb',
          borderWidth: 2,
          pointRadius: 7,
          pointHoverRadius: 10,
        },
      ],
    };
  }, [models, paretoXDef, paretoYDef]);

  const scatterLabelsPlugin: Plugin<'scatter'> = useMemo(
    () => ({
      id: 'scatterPointLabels',
      afterDatasetsDraw(chart) {
        const { ctx, chartArea } = chart;
        if (!chartArea) return;
        ctx.save();

        // Collect all visible points to compute & draw the Pareto Efficiency Frontier
        const visiblePoints: Array<{
          px: number;
          py: number;
          valX: number;
          valY: number;
          shortName: string;
        }> = [];

        chart.data.datasets.forEach((dataset, dsIndex) => {
          const meta = chart.getDatasetMeta(dsIndex);
          if (meta.hidden) return;
          meta.data.forEach((point, ptIndex) => {
            if (
              point.x < chartArea.left ||
              point.x > chartArea.right ||
              point.y < chartArea.top ||
              point.y > chartArea.bottom
            ) {
              return;
            }
            const raw = dataset.data[ptIndex] as any;
            if (!raw?.shortName) return;
            visiblePoints.push({
              px: point.x,
              py: point.y,
              valX: Number(raw.x),
              valY: Number(raw.y),
              shortName: raw.shortName,
            });
          });
        });

        // Compute non-dominated Pareto Frontier points
        if (visiblePoints.length >= 2) {
          const xHigherBetter = paretoXDef.higherIsBetter;
          const yHigherBetter = paretoYDef.higherIsBetter;
          const sortedForFrontier = [...visiblePoints].sort((a, b) =>
            xHigherBetter ? b.valX - a.valX : a.valX - b.valX
          );
          const frontier: typeof visiblePoints = [];
          let bestY = yHigherBetter ? -Infinity : Infinity;
          for (const pt of sortedForFrontier) {
            const improves = yHigherBetter ? pt.valY > bestY : pt.valY < bestY;
            if (improves) {
              frontier.push(pt);
              bestY = pt.valY;
            }
          }

          if (frontier.length >= 2) {
            ctx.save();
            ctx.beginPath();
            ctx.rect(
              chartArea.left,
              chartArea.top,
              chartArea.right - chartArea.left,
              chartArea.bottom - chartArea.top
            );
            ctx.clip();

            ctx.beginPath();
            ctx.moveTo(frontier[0].px, frontier[0].py);
            for (let i = 1; i < frontier.length; i++) {
              ctx.lineTo(frontier[i].px, frontier[i].py);
            }
            ctx.strokeStyle = isDark
              ? 'rgba(96, 165, 250, 0.55)'
              : 'rgba(37, 99, 235, 0.45)';
            ctx.lineWidth = 1.75;
            ctx.setLineDash([5, 4]);
            ctx.stroke();
            ctx.restore();
          }
        }

        ctx.font = "500 10.5px 'DM Sans', sans-serif";
        ctx.fillStyle = isDark ? '#cbd5e1' : '#334155';
        ctx.textBaseline = 'middle';

        const placedBoxes: Array<{
          x: number;
          y: number;
          w: number;
          h: number;
        }> = [];

        // Prioritize highest-scoring Y points first and try 4 offsets (right, left, above, below)
        const labelPriorityPoints = [...visiblePoints].sort((a, b) =>
          paretoYDef.higherIsBetter ? b.valY - a.valY : a.valY - b.valY
        );

        for (const pt of labelPriorityPoints) {
          const label = pt.shortName;
          const textWidth = ctx.measureText(label).width;
          const labelHeight = 14;

          const candidates = [
            { x: pt.px + 10, y: pt.py - 2 },
            { x: pt.px - textWidth - 10, y: pt.py - 2 },
            { x: pt.px - textWidth / 2, y: pt.py - 14 },
            { x: pt.px - textWidth / 2, y: pt.py + 14 },
          ];

          for (const cand of candidates) {
            const drawX = Math.min(
              chartArea.right - textWidth - 4,
              Math.max(chartArea.left + 4, cand.x)
            );
            const drawY = Math.min(
              chartArea.bottom - labelHeight / 2 - 2,
              Math.max(chartArea.top + labelHeight / 2 + 2, cand.y)
            );

            const collides = placedBoxes.some(
              (box) =>
                drawX < box.x + box.w + 4 &&
                drawX + textWidth + 4 > box.x &&
                drawY - labelHeight / 2 < box.y + box.h + 2 &&
                drawY + labelHeight / 2 + 2 > box.y
            );

            if (!collides) {
              ctx.fillText(label, drawX, drawY);
              placedBoxes.push({
                x: drawX,
                y: drawY - labelHeight / 2,
                w: textWidth,
                h: labelHeight,
              });
              break;
            }
          }
        }

        ctx.restore();
      },
    }),
    [isDark, paretoXDef.higherIsBetter, paretoYDef.higherIsBetter]
  );

  const scatterOptions: ChartOptions<'scatter'> = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      layout: {
        padding: {
          right: 24,
          top: 10,
        },
      },
      onClick: (_evt, elements, chart) => {
        if (elements.length > 0) {
          const { datasetIndex, index } = elements[0];
          const raw = chart.data.datasets[datasetIndex]?.data[index] as any;
          if (raw?.modelObj) onSelectModelDetail(raw.modelObj);
        }
      },
      plugins: {
        legend: {
          position: 'bottom',
          labels: {
            color: textColor,
            boxWidth: 10,
            boxHeight: 10,
            usePointStyle: true,
            pointStyle: 'circle',
            padding: 18,
            font: {
              family: "'DM Sans', sans-serif",
              size: 12,
              weight: 500,
            },
          },
        },
        tooltip: {
          backgroundColor: tooltipBg,
          titleColor: tooltipText,
          bodyColor: tooltipText,
          borderColor: tooltipBorder,
          borderWidth: 1,
          padding: 12,
          cornerRadius: 8,
          callbacks: {
            title: (items) => {
              const raw = items[0]?.raw as any;
              return raw ? `${raw.modelName} (${raw.provider})` : '';
            },
            label: (ctx) => {
              const raw = ctx.raw as any;
              return [
                ` ${paretoYDef.shortLabel}: ${Number(raw.y).toFixed(paretoYDef.decimals)} ${paretoYDef.unit}`,
                ` ${paretoXDef.shortLabel}: ${Number(raw.x).toFixed(paretoXDef.decimals)} ${paretoXDef.unit}`,
                ` Velocità: ${raw.throughput !== null && raw.throughput !== undefined ? `${raw.throughput} tok/s` : 'N/D'}`,
              ];
            },
          },
        },
        zoom: {
          pan: {
            enabled: true,
            mode: 'xy',
            modifierKey: mouseInteractionMode === 'pan' ? undefined : 'shift',
            onPanComplete: () => setIsZoomed(true),
          },
          zoom: {
            wheel: {
              enabled: true,
              speed: 0.1,
              modifierKey: wheelZoomAlwaysOn || isFullscreen ? null : 'ctrl',
            },
            pinch: { enabled: true },
            drag: {
              enabled: mouseInteractionMode === 'zoom',
              backgroundColor: 'rgba(37, 99, 235, 0.14)',
              borderColor: 'rgba(37, 99, 235, 0.75)',
              borderWidth: 1,
              threshold: 10,
            },
            mode: 'xy',
            onZoomComplete: () => setIsZoomed(true),
          },
        },
      },
      scales: {
        x: {
          grid: { color: gridColor },
          ticks: {
            color: mutedTextColor,
            font: {
              family: "'JetBrains Mono', monospace",
              size: 11,
            },
          },
          title: {
            display: true,
            text: `Asse X: ${paretoXDef.label} (${paretoXDef.unit})`,
            color: textColor,
            font: {
              family: "'DM Sans', sans-serif",
              size: 12,
              weight: 600,
            },
          },
        },
        y: {
          grid: { color: gridColor },
          ticks: {
            color: mutedTextColor,
            font: {
              family: "'JetBrains Mono', monospace",
              size: 11,
            },
          },
          title: {
            display: true,
            text: `Asse Y: ${paretoYDef.label} (${paretoYDef.unit})`,
            color: textColor,
            font: {
              family: "'DM Sans', sans-serif",
              size: 12,
              weight: 600,
            },
          },
        },
      },
    }),
    [
      gridColor,
      isFullscreen,
      mouseInteractionMode,
      mutedTextColor,
      onSelectModelDetail,
      paretoXDef,
      paretoYDef,
      textColor,
      tooltipBg,
      tooltipBorder,
      tooltipText,
      wheelZoomAlwaysOn,
    ]
  );

  // Quick comparative highlights for the currently filtered dataset
  const comparisonHighlights = useMemo(() => {
    if (models.length === 0) return null;
    const withElo = models.filter((m) => m.arenaElo !== null);
    const withSwe = models.filter((m) => m.sweBench !== null);
    const withSpeed = models.filter((m) => m.throughput !== null);
    const bestElo =
      [...withElo].sort((a, b) => (b.arenaElo ?? 0) - (a.arenaElo ?? 0))[0] ??
      null;
    const bestSwe =
      [...withSwe].sort((a, b) => (b.sweBench ?? 0) - (a.sweBench ?? 0))[0] ??
      null;
    const cheapest = [...models].sort((a, b) => a.costPer1M - b.costPer1M)[0];
    const fastest =
      [...withSpeed].sort(
        (a, b) => (b.throughput ?? 0) - (a.throughput ?? 0)
      )[0] ?? null;
    return { bestElo, bestSwe, cheapest, fastest };
  }, [models]);

  const effectiveCanvasHeight = isFullscreen
    ? 'calc(100vh - 285px)'
    : `${
        preferences.activeChartTab === 'bar'
          ? Math.max(customChartHeight, sortedBarModels.length * 34)
          : customChartHeight
      }px`;

  const hasActiveZoom =
    preferences.activeChartTab === 'radar' ? radarZoomBoost !== 0 : isZoomed;

  return (
    <>
      {isFullscreen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/70 backdrop-blur-xs"
          onClick={() => setIsFullscreen(false)}
          aria-hidden="true"
        />
      )}

      <section
        id="grafici"
        className={
          isFullscreen
            ? 'fixed inset-3 sm:inset-5 z-50 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-4 sm:p-6 flex flex-col shadow-2xl overflow-y-auto'
            : 'studio-panel bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-xl p-4 sm:p-5 flex flex-col h-full'
        }
      >
        {/* Top Row: Title + Segmented Mode Switcher + Expand Button */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 pb-3.5 border-b border-slate-200 dark:border-slate-800">
          <div className="min-w-0">
            <span className="text-[10px] font-mono uppercase tracking-widest text-blue-600 dark:text-blue-400 block">
              VISUALIZZAZIONE TELEMETRICA
            </span>
            <h2 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-slate-100">
              Analisi Visiva Interattiva
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
              Trascina per zoomare · Doppio clic per ripristinare · Trascina il bordo inferiore per ridimensionare l&apos;altezza.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start md:self-auto shrink-0">
            <div
              role="tablist"
              aria-label="Modalità grafico"
              className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/90 rounded-lg shrink-0"
            >
              <button
                type="button"
                role="tab"
                aria-selected={preferences.activeChartTab === 'radar'}
                onClick={() => handleSwitchTab('radar')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  preferences.activeChartTab === 'radar'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                Radar
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={preferences.activeChartTab === 'bar'}
                onClick={() => handleSwitchTab('bar')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  preferences.activeChartTab === 'bar'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                Classifica Barre
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={preferences.activeChartTab === 'pareto'}
                onClick={() => handleSwitchTab('pareto')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  preferences.activeChartTab === 'pareto'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                Qualità / Costo
              </button>
            </div>

            <button
              type="button"
              onClick={handleExportPng}
              title="Salva immagine PNG ad alta risoluzione del grafico"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
              <span>Salva PNG</span>
            </button>

            <button
              type="button"
              onClick={() => setIsFullscreen(!isFullscreen)}
              title={isFullscreen ? 'Esci da schermo intero (Esc)' : 'Espandi grafico a schermo intero'}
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

        {/* Clean Contextual Sub-Toolbar */}
        <div className="py-3 border-b border-slate-100 dark:border-slate-800/70 space-y-2.5">
          {preferences.activeChartTab === 'radar' && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400 mr-1">
                    Preset rapidi:
                  </span>
                  <button
                    type="button"
                    onClick={() => applyComparePreset('top5')}
                    className="px-2.5 py-1 text-xs font-medium rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    Top 5 Arena
                  </button>
                  <button
                    type="button"
                    onClick={() => applyComparePreset('coding')}
                    className="px-2.5 py-1 text-xs font-medium rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    Leader Coding
                  </button>
                  <button
                    type="button"
                    onClick={() => applyComparePreset('open')}
                    className="px-2.5 py-1 text-xs font-medium rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    Solo Open-Weight
                  </button>
                </div>

                {uncomparedModels.length > 0 && comparedModels.length < 6 && (
                  <div className="flex items-center gap-1.5">
                    <Plus className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <select
                      aria-label="Aggiungi modello al confronto radar"
                      value=""
                      onChange={(e) => {
                        if (e.target.value) onToggleCompareModel(e.target.value);
                      }}
                      className="px-2.5 py-1 text-xs font-medium rounded-md bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
                    >
                      <option value="">Aggiungi modello ({comparedModels.length}/6)...</option>
                      {uncomparedModels.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name} ({m.provider})
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                {comparedModels.map((m, idx) => {
                  const color = MODEL_PALETTE[idx % MODEL_PALETTE.length].border;
                  return (
                    <div
                      key={m.id}
                      className="inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700/90 bg-slate-50 dark:bg-slate-800/70 text-slate-800 dark:text-slate-200"
                    >
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: color }}
                        aria-hidden="true"
                      />
                      <button
                        type="button"
                        onClick={() => onSelectModelDetail(m)}
                        className="hover:underline cursor-pointer whitespace-nowrap"
                      >
                        {m.name}
                      </button>
                      {comparedModels.length > 1 && (
                        <button
                          type="button"
                          onClick={() => onToggleCompareModel(m.id)}
                          aria-label={`Rimuovi ${m.name} dal grafico`}
                          className="p-0.5 text-slate-400 hover:text-slate-900 dark:hover:text-white rounded cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {preferences.activeChartTab === 'bar' && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <label
                  htmlFor="bar-metric-select"
                  className="text-xs font-medium text-slate-600 dark:text-slate-300"
                >
                  Metrica di classifica:
                </label>
                <select
                  id="bar-metric-select"
                  value={preferences.barChartMetric}
                  onChange={(e) =>
                    onUpdatePreferences({
                      barChartMetric: e.target.value as MetricKey,
                    })
                  }
                  className="px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {METRIC_DEFINITIONS.map((def) => (
                    <option key={def.key} value={def.key}>
                      {def.label} ({def.unit})
                    </option>
                  ))}
                </select>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {activeBarMetricDef.description}
                </span>
              </div>
              <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-amber-500 inline-block" />
                  #1 Leader
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-blue-600 inline-block" />
                  Proprietario
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-emerald-600 inline-block" />
                  Open-Weight
                </span>
              </div>
            </div>
          )}

          {preferences.activeChartTab === 'pareto' && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-4">
                <div className="flex items-center gap-2">
                  <label
                    htmlFor="pareto-x-select"
                    className="text-xs font-medium text-slate-600 dark:text-slate-300"
                  >
                    Asse X:
                  </label>
                  <select
                    id="pareto-x-select"
                    value={preferences.paretoXMetric}
                    onChange={(e) =>
                      onUpdatePreferences({
                        paretoXMetric: e.target.value as MetricKey,
                      })
                    }
                    className="px-2.5 py-1.5 text-xs font-medium rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                  >
                    {METRIC_DEFINITIONS.map((def) => (
                      <option key={def.key} value={def.key}>
                        {def.shortLabel} ({def.unit})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-2">
                  <label
                    htmlFor="pareto-y-select"
                    className="text-xs font-medium text-slate-600 dark:text-slate-300"
                  >
                    Asse Y:
                  </label>
                  <select
                    id="pareto-y-select"
                    value={preferences.paretoYMetric}
                    onChange={(e) =>
                      onUpdatePreferences({
                        paretoYMetric: e.target.value as MetricKey,
                      })
                    }
                    className="px-2.5 py-1.5 text-xs font-medium rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                  >
                    {METRIC_DEFINITIONS.map((def) => (
                      <option key={def.key} value={def.key}>
                        {def.shortLabel} ({def.unit})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                In alto a sinistra: prestazioni elevate al costo minore
              </span>
            </div>
          )}

          {/* Mouse Zoom & Interaction Controls Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800/60">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              {preferences.activeChartTab !== 'radar' && (
                <div className="inline-flex items-center gap-1 p-0.5 bg-slate-100 dark:bg-slate-800 rounded-md">
                  <button
                    type="button"
                    onClick={() => setMouseInteractionMode('zoom')}
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium transition-colors cursor-pointer ${
                      mouseInteractionMode === 'zoom'
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    <MousePointerClick className="w-3 h-3" />
                    <span>Trascina per Zoom</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setMouseInteractionMode('pan')}
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium transition-colors cursor-pointer ${
                      mouseInteractionMode === 'pan'
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    <Move className="w-3 h-3" />
                    <span>Trascina per Spostare</span>
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={() => setWheelZoomAlwaysOn(!wheelZoomAlwaysOn)}
                className={`px-2.5 py-1 rounded-md border text-xs font-medium transition-colors cursor-pointer ${
                  wheelZoomAlwaysOn || isFullscreen
                    ? 'bg-blue-50 dark:bg-blue-950/40 border-blue-300 dark:border-blue-800 text-blue-700 dark:text-blue-300'
                    : 'bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-slate-400'
                }`}
              >
                {wheelZoomAlwaysOn || isFullscreen
                  ? 'Rotellina Mouse: Zoom Attivo'
                  : 'Rotellina Mouse: Ctrl + Scroll'}
              </button>

              {preferences.activeChartTab === 'radar' && (
                <span className="font-mono tabular-nums text-xs text-slate-500 dark:text-slate-400">
                  Scala: {radarMinScale}%–100%
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleZoomOut}
                title="Riduci zoom"
                aria-label="Riduci zoom"
                className="p-1.5 rounded-md bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleZoomIn}
                title="Ingrandisci zoom"
                aria-label="Ingrandisci zoom"
                className="p-1.5 rounded-md bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              {hasActiveZoom && (
                <button
                  type="button"
                  onClick={handleResetZoom}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md bg-blue-600 text-white hover:bg-blue-700 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset Zoom</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Chart Canvas Viewport */}
        <div
          onWheel={handleRadarWheel}
          onDoubleClick={handleResetZoom}
          className={`mt-4 w-full relative flex-1 select-none ${
            preferences.activeChartTab !== 'radar'
              ? mouseInteractionMode === 'pan'
                ? 'cursor-grab active:cursor-grabbing'
                : 'cursor-crosshair'
              : ''
          }`}
          style={{ minHeight: effectiveCanvasHeight }}
        >
          {models.length === 0 ? (
            <div className="h-[360px] flex flex-col items-center justify-center text-center p-6">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                Nessun modello corrisponde ai filtri selezionati.
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Amplia i criteri di ricerca o premi Reset nel pannello filtri per ripristinare la vista.
              </p>
            </div>
          ) : preferences.activeChartTab === 'bar' &&
            sortedBarModels.length === 0 ? (
            <div className="h-[360px] flex flex-col items-center justify-center text-center p-6">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                Nessun punteggio disponibile per &quot;{activeBarMetricDef.shortLabel}&quot; nei modelli filtrati.
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Seleziona Costo o Contesto, oppure passa all&apos;ambito Con Benchmark.
              </p>
            </div>
          ) : preferences.activeChartTab === 'pareto' &&
            scatterData.datasets[0].data.length +
              scatterData.datasets[1].data.length ===
              0 ? (
            <div className="h-[360px] flex flex-col items-center justify-center text-center p-6">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                Nessun modello filtrato possiede entrambe le metriche ({paretoXDef.shortLabel} e {paretoYDef.shortLabel}).
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Scegli un&apos;altra coppia di assi o attiva l&apos;ambito Con Benchmark.
              </p>
            </div>
          ) : (
            <>
              {preferences.activeChartTab === 'radar' && (
                <Radar
                  ref={radarChartRef}
                  data={radarData}
                  options={radarOptions}
                />
              )}
              {preferences.activeChartTab === 'bar' && (
                <Bar
                  ref={barChartRef}
                  key={`bar-${activeBarMetricDef.key}-${isDark}`}
                  data={barData}
                  options={barOptions}
                  plugins={[barValueLabelsPlugin]}
                />
              )}
              {preferences.activeChartTab === 'pareto' && (
                <Scatter
                  ref={scatterChartRef}
                  key={`scatter-${isDark}`}
                  data={scatterData}
                  options={scatterOptions}
                  plugins={[scatterLabelsPlugin]}
                />
              )}
            </>
          )}
        </div>

        {/* Mouse-Draggable Bottom Resize Handle (when not in fullscreen) */}
        {!isFullscreen && (
          <div
            onPointerDown={handleStartResize}
            onDoubleClick={() => setCustomChartHeight(490)}
            title="Trascina con il mouse per ingrandire o ridurre l'altezza del grafico (doppio clic per ripristinare)"
            className={`mt-3 py-1.5 flex items-center justify-center gap-2 rounded-md border border-dashed transition-colors cursor-ns-resize select-none text-xs ${
              isResizingHeight
                ? 'border-blue-500 bg-blue-50/60 dark:bg-blue-950/30 text-blue-600 dark:text-blue-400'
                : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 text-slate-400 dark:text-slate-500'
            }`}
          >
            <GripHorizontal className="w-4 h-4" />
            <span className="font-mono tabular-nums">
              {isResizingHeight
                ? `Altezza grafico: ${customChartHeight}px`
                : 'Trascina per ridimensionare il grafico'}
            </span>
          </div>
        )}

        {/* Bottom Comparison Insight Strip */}
        {comparisonHighlights && models.length > 0 && (
          <div className="mt-3 pt-3.5 border-t border-slate-200 dark:border-slate-800 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
            <div className="min-w-0">
              <span className="text-slate-500 dark:text-slate-400 block">
                Top Arena nel set
              </span>
              {comparisonHighlights.bestElo ? (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      comparisonHighlights.bestElo &&
                      onSelectModelDetail(comparisonHighlights.bestElo)
                    }
                    className="font-semibold text-slate-900 dark:text-slate-100 hover:text-blue-600 dark:hover:text-blue-400 truncate block mt-0.5 text-left w-full cursor-pointer"
                  >
                    {comparisonHighlights.bestElo.name}
                  </button>
                  <span className="font-mono tabular-nums text-blue-600 dark:text-blue-400">
                    {comparisonHighlights.bestElo.arenaElo} ELO
                  </span>
                </>
              ) : (
                <span className="text-slate-400 mt-0.5 block">N/D</span>
              )}
            </div>

            <div className="min-w-0">
              <span className="text-slate-500 dark:text-slate-400 block">
                Top Coding (SWE)
              </span>
              {comparisonHighlights.bestSwe ? (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      comparisonHighlights.bestSwe &&
                      onSelectModelDetail(comparisonHighlights.bestSwe)
                    }
                    className="font-semibold text-slate-900 dark:text-slate-100 hover:text-blue-600 dark:hover:text-blue-400 truncate block mt-0.5 text-left w-full cursor-pointer"
                  >
                    {comparisonHighlights.bestSwe.name}
                  </button>
                  <span className="font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                    {comparisonHighlights.bestSwe.sweBench?.toFixed(1)}%
                  </span>
                </>
              ) : (
                <span className="text-slate-400 mt-0.5 block">N/D</span>
              )}
            </div>

            <div className="min-w-0">
              <span className="text-slate-500 dark:text-slate-400 block">
                Più Economico
              </span>
              <button
                type="button"
                onClick={() => onSelectModelDetail(comparisonHighlights.cheapest)}
                className="font-semibold text-slate-900 dark:text-slate-100 hover:text-blue-600 dark:hover:text-blue-400 truncate block mt-0.5 text-left w-full cursor-pointer"
              >
                {comparisonHighlights.cheapest.name}
              </button>
              <span className="font-mono tabular-nums text-amber-600 dark:text-amber-400">
                ${comparisonHighlights.cheapest.costPer1M.toFixed(2)} / 1M
              </span>
            </div>

            <div className="min-w-0">
              <span className="text-slate-500 dark:text-slate-400 block">
                Più Veloce
              </span>
              {comparisonHighlights.fastest ? (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      comparisonHighlights.fastest &&
                      onSelectModelDetail(comparisonHighlights.fastest)
                    }
                    className="font-semibold text-slate-900 dark:text-slate-100 hover:text-blue-600 dark:hover:text-blue-400 truncate block mt-0.5 text-left w-full cursor-pointer"
                  >
                    {comparisonHighlights.fastest.name}
                  </button>
                  <span className="font-mono tabular-nums text-slate-600 dark:text-slate-300">
                    {comparisonHighlights.fastest.throughput} tok/s
                  </span>
                </>
              ) : (
                <span className="text-slate-400 mt-0.5 block">N/D</span>
              )}
            </div>
          </div>
        )}
      </section>
    </>
  );
};
