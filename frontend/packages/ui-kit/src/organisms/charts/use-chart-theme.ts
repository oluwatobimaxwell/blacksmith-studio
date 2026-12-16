import { useMemo } from 'react'
import { useColorModeValue, useToken } from '@chakra-ui/react'

export interface ChartTheme {
  accent: string
  /** Every series that is not the point of the chart. */
  series: string
  /** The one series the chart is about. */
  key: string
  accentSoft: string
  ink: string
  inkMuted: string
  inkFaint: string
  grid: string
  surface: string
  fontFamily: string
  mode: 'light' | 'dark'
}

export function useChartTheme(): ChartTheme {
  const mode = useColorModeValue('light', 'dark') as 'light' | 'dark'
  const [accent, accentSoft, ink, inkMuted, inkFaint, borderSubtle, surface] = useToken('colors', [
    'accent',
    'accent.soft',
    'ink',
    'ink.muted',
    'ink.faint',
    'border.subtle',
    'surface.paper',
  ])
  const [fontFamily] = useToken('fonts', ['body'])
  // Forge draws grey first with the brand green on the series that
  // matters. Classic has no chart tokens, so both fall back to accent.
  const [series, key] = useToken('colors', ['chart.series', 'chart.key'], [accent, accent])

  return useMemo(
    () => ({
      accent,
      series,
      key,
      accentSoft,
      ink,
      inkMuted,
      inkFaint,
      grid: borderSubtle,
      surface,
      fontFamily,
      mode,
    }),
    [accent, series, key, accentSoft, ink, inkMuted, inkFaint, borderSubtle, surface, fontFamily, mode],
  )
}
