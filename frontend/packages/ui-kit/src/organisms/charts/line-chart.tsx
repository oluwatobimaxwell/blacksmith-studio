import { useMemo } from 'react'
import Chart from 'react-apexcharts'
import type { ApexOptions } from 'apexcharts'
import { useChartTheme } from './use-chart-theme'

export interface LineSeries {
  name: string
  // `null` is a hole in the series, not a zero — ApexCharts leaves the
  // line broken there. Use it for "no reading", so a chart never has to
  // invent a value to stay continuous.
  data: (number | null)[]
  color?: string
}

interface LineChartProps {
  series: LineSeries[]
  categories: string[]
  height?: number
  yMin?: number
  yMax?: number
  yStepSize?: number
  yFormatter?: (value: number) => string
  xFormatter?: (value: string) => string
  /** At most this many labels along the x axis, for a long run of categories on a narrow chart. */
  xTickAmount?: number
  smooth?: boolean
  fillArea?: boolean
  showGrid?: boolean
  showXAxis?: boolean
  showYAxis?: boolean
}

export function LineChart({
  series,
  categories,
  height = 96,
  yMin,
  yMax,
  yStepSize,
  yFormatter,
  xFormatter,
  xTickAmount,
  smooth = true,
  fillArea = false,
  showGrid = true,
  showXAxis = true,
  showYAxis = false,
}: LineChartProps) {
  const theme = useChartTheme()

  const options = useMemo<ApexOptions>(
    () => ({
      chart: {
        type: fillArea ? 'area' : 'line',
        toolbar: { show: false },
        zoom: { enabled: false },
        animations: { enabled: true, speed: 240 },
        parentHeightOffset: 0,
        fontFamily: theme.fontFamily,
        background: 'transparent',
      },
      colors: series.map((s) => s.color ?? theme.series),
      stroke: {
        curve: smooth ? 'smooth' : 'straight',
        width: 2,
        lineCap: 'round',
      },
      fill: fillArea
        ? {
            type: 'gradient',
            gradient: {
              shade: theme.mode,
              type: 'vertical',
              opacityFrom: 0.28,
              opacityTo: 0,
              stops: [0, 100],
            },
          }
        : { opacity: 1 },
      grid: {
        show: showGrid,
        borderColor: theme.grid,
        strokeDashArray: 3,
        padding: { top: 4, right: 8, bottom: 0, left: 8 },
        xaxis: { lines: { show: false } },
        yaxis: { lines: { show: showGrid } },
      },
      xaxis: {
        categories,
        ...(xTickAmount ? { tickAmount: xTickAmount } : {}),
        labels: {
          show: showXAxis,
          style: {
            colors: theme.inkFaint,
            fontFamily: theme.fontFamily,
            fontSize: '10.5px',
          },
          // Left out rather than set to `undefined`: ApexCharts merges an explicit `undefined` over its own default.
          ...(xFormatter ? { formatter: xFormatter } : {}),
        },
        axisBorder: { show: false },
        axisTicks: { show: false },
        tooltip: { enabled: false },
      },
      yaxis: {
        show: showYAxis,
        min: yMin,
        max: yMax,
        tickAmount: yStepSize && yMin != null && yMax != null ? Math.round((yMax - yMin) / yStepSize) : undefined,
        labels: {
          style: {
            colors: theme.inkFaint,
            fontFamily: theme.fontFamily,
            fontSize: '10.5px',
          },
          formatter: yFormatter ? (v: number) => yFormatter(v) : undefined,
        },
      },
      markers: { size: 0, hover: { size: 4 } },
      tooltip: {
        theme: theme.mode,
        style: { fontFamily: theme.fontFamily, fontSize: '12px' },
        marker: { show: true },
        // Each left out when unset: an explicit `undefined` replaces Apex's default and it then reads `.show` off it.
        ...(xFormatter
          ? {
              x: {
                formatter: (_val: number, opts?: { dataPointIndex?: number }) => {
                  const idx = opts?.dataPointIndex ?? -1
                  const raw = categories[idx] ?? ''
                  return xFormatter(String(raw))
                },
              },
            }
          : {}),
        ...(yFormatter ? { y: { formatter: yFormatter } } : {}),
      },
      dataLabels: { enabled: false },
      legend: { show: false },
    }),
    [
      series,
      categories,
      theme,
      smooth,
      fillArea,
      showGrid,
      showXAxis,
      showYAxis,
      yMin,
      yMax,
      yStepSize,
      yFormatter,
      xFormatter,
      xTickAmount,
    ],
  )

  return (
    <Chart
      key={theme.mode}
      options={options}
      series={series.map((s) => ({ name: s.name, data: s.data }))}
      type={fillArea ? 'area' : 'line'}
      height={height}
      width="100%"
    />
  )
}
