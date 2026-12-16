import { useMemo } from 'react'
import Chart from 'react-apexcharts'
import type { ApexOptions } from 'apexcharts'
import { useChartTheme } from './use-chart-theme'

export interface BarSeries {
  name: string
  data: number[]
  color?: string
}

interface BarChartProps {
  series: BarSeries[]
  categories: string[]
  height?: number
  horizontal?: boolean
  stacked?: boolean
  yFormatter?: (value: number) => string
  xFormatter?: (value: string) => string
  showGrid?: boolean
  showXAxis?: boolean
  showYAxis?: boolean
  distributed?: boolean
  /** Share of each slot a bar fills, such as '36%' for slimmer bars. */
  columnWidth?: string
  /** Keeps the x labels level, leaving out any that would overlap, rather than tilting them to fit. The tooltip
   *  still names each bar by its whole category, however `xFormatter` shortens the label. */
  hasLevelLabels?: boolean
}

export function BarChart({
  series,
  categories,
  height = 176,
  horizontal = false,
  stacked = false,
  yFormatter,
  xFormatter,
  showGrid = true,
  showXAxis = true,
  showYAxis = false,
  distributed = false,
  columnWidth = '58%',
  hasLevelLabels = false,
}: BarChartProps) {
  const theme = useChartTheme()

  const options = useMemo<ApexOptions>(
    () => ({
      chart: {
        type: 'bar',
        stacked,
        toolbar: { show: false },
        zoom: { enabled: false },
        animations: { enabled: true, speed: 220 },
        parentHeightOffset: 0,
        fontFamily: theme.fontFamily,
        background: 'transparent',
      },
      colors: series.map((s) => s.color ?? theme.series),
      plotOptions: {
        bar: {
          horizontal,
          borderRadius: 3,
          borderRadiusApplication: 'end',
          columnWidth,
          distributed,
        },
      },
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
        labels: {
          show: showXAxis,
          style: {
            colors: theme.inkFaint,
            fontFamily: theme.fontFamily,
            fontSize: '10.5px',
          },
          formatter: xFormatter,
          ...(hasLevelLabels ? { rotate: 0, rotateAlways: false, hideOverlappingLabels: true } : {}),
        },
        axisBorder: { show: false },
        axisTicks: { show: false },
      },
      yaxis: {
        show: showYAxis,
        labels: {
          style: {
            colors: theme.inkFaint,
            fontFamily: theme.fontFamily,
            fontSize: '10.5px',
          },
          formatter: yFormatter ? (v: number) => yFormatter(v) : undefined,
        },
      },
      tooltip: {
        theme: theme.mode,
        style: { fontFamily: theme.fontFamily, fontSize: '12px' },
        // Each left out when unset: an explicit `undefined` replaces Apex's default and it then reads `.show` off it.
        ...(hasLevelLabels ? { x: { formatter: (value: number | string) => String(value) } } : {}),
        ...(yFormatter ? { y: { formatter: yFormatter } } : {}),
      },
      dataLabels: { enabled: false },
      legend: { show: false },
    }),
    [
      series,
      categories,
      theme,
      horizontal,
      stacked,
      showGrid,
      showXAxis,
      showYAxis,
      yFormatter,
      xFormatter,
      distributed,
      columnWidth,
      hasLevelLabels,
    ],
  )

  return (
    <Chart
      key={theme.mode}
      options={options}
      series={series.map((s) => ({ name: s.name, data: s.data }))}
      type="bar"
      height={height}
      width="100%"
    />
  )
}
