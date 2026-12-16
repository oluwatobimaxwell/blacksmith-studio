import { useMemo } from 'react'
import Chart from 'react-apexcharts'
import type { ApexOptions } from 'apexcharts'
import { useChartTheme } from './use-chart-theme'

export interface PieSlice {
  label: string
  value: number
  color?: string
}

interface PieChartProps {
  slices: PieSlice[]
  height?: number
  variant?: 'pie' | 'donut'
  showLegend?: boolean
  valueFormatter?: (value: number) => string
}

export function PieChart({
  slices,
  height = 220,
  variant = 'donut',
  showLegend = true,
  valueFormatter,
}: PieChartProps) {
  const theme = useChartTheme()
  const paletteFallback = useMemo(() => [theme.key, theme.inkMuted, theme.inkFaint, theme.accentSoft], [theme])

  const options = useMemo<ApexOptions>(
    () => ({
      chart: {
        type: variant,
        toolbar: { show: false },
        animations: { enabled: true, speed: 220 },
        parentHeightOffset: 0,
        fontFamily: theme.fontFamily,
        background: 'transparent',
      },
      labels: slices.map((s) => s.label),
      colors: slices.map((s, i) => s.color ?? paletteFallback[i % paletteFallback.length]!),
      stroke: { width: 2, colors: [theme.surface] },
      dataLabels: { enabled: false },
      legend: {
        show: showLegend,
        position: 'bottom',
        labels: { colors: theme.inkMuted },
        fontFamily: theme.fontFamily,
        fontSize: '12px',
        markers: { size: 6 },
        itemMargin: { horizontal: 8, vertical: 4 },
      },
      plotOptions: {
        pie: {
          donut: {
            size: '62%',
            labels: {
              show: variant === 'donut',
              // Only set a formatter when there is one: an explicit
              // `undefined` replaces ApexCharts' default and the donut
              // never draws.
              total: {
                show: true,
                showAlways: true,
                label: 'Total',
                color: theme.inkFaint,
                fontFamily: theme.fontFamily,
                fontSize: '11px',
                ...(valueFormatter
                  ? {
                      formatter: (w: { globals: { seriesTotals: number[] } }) =>
                        valueFormatter(w.globals.seriesTotals.reduce((a, b) => a + b, 0)),
                    }
                  : {}),
              },
              value: {
                show: true,
                color: theme.ink,
                fontFamily: theme.fontFamily,
                fontSize: '20px',
                fontWeight: 600,
                ...(valueFormatter ? { formatter: (val: string) => valueFormatter(Number(val)) } : {}),
              },
            },
          },
          expandOnClick: false,
        },
      },
      tooltip: {
        theme: theme.mode,
        style: { fontFamily: theme.fontFamily, fontSize: '12px' },
        ...(valueFormatter ? { y: { formatter: valueFormatter } } : {}),
      },
    }),
    [slices, theme, variant, showLegend, valueFormatter, paletteFallback],
  )

  return (
    <Chart
      key={theme.mode}
      options={options}
      series={slices.map((s) => s.value)}
      type={variant}
      height={height}
      width="100%"
    />
  )
}
