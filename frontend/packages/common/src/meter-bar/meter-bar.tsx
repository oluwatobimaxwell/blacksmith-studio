import { Box } from '@chakra-ui/react'

interface MeterBarProps {
  /** 0 to 100. */
  percent: number
  label: string
  height?: string
  tone?: 'accent' | 'success'
}

/** A track with a fill: how much of something is done. */
export function MeterBar({ percent, label, height = '6px', tone = 'accent' }: MeterBarProps) {
  const value = Math.max(0, Math.min(100, Math.round(percent)))
  return (
    <Box
      h={height}
      borderRadius="pill"
      bg="surface.subtle"
      overflow="hidden"
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={value}
    >
      <Box h="full" w={`${value}%`} borderRadius="pill" bg={tone} transition="width 240ms ease" />
    </Box>
  )
}
