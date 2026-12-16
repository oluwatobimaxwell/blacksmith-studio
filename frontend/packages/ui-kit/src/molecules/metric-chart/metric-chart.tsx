import { useMemo } from 'react'
import { Box, type BoxProps } from '@chakra-ui/react'
import { Flex } from '../../atoms/flex'
import { Text } from '../../atoms/text'
import { useChartHover } from './use-chart-hover'
import { chartMax, chartPaths, chartX, chartY, type MetricChartPoint } from './utils/chart-paths'

export interface MetricChartProps extends Omit<BoxProps, 'children'> {
  /** Oldest first, evenly spaced. */
  points: readonly MetricChartPoint[]
  /** The top of the scale, e.g. 100 for a share. Default: a little over the highest value. */
  max?: number
  formatValue: (value: number) => string
  /** A point's time, in its tooltip and under the chart's ends. */
  formatTime: (at: string) => string
  /** Plot height. Default 140px. */
  plotHeight?: string
  /** What the chart shows, for screen readers. */
  ariaLabel: string
}

const GRID = [0, 50, 100]

/**
 * One measure over time as a thin line on a soft area, gaps where nothing was measured, on a quiet three-line grid.
 * Hovering shows the time and value under the pointer. One series only: put two measures in two charts.
 */
export function MetricChart({
  points,
  max,
  formatValue,
  formatTime,
  plotHeight = '140px',
  ariaLabel,
  ...rest
}: MetricChartProps) {
  const top = chartMax(points, max)
  const paths = useMemo(() => chartPaths(points, top), [points, top])
  const hover = useChartHover(points.length)
  const hovered = hover.index !== null ? (points[hover.index] ?? null) : null
  const first = points[0]
  const last = points[points.length - 1]
  const hoveredX = hover.index !== null ? chartX(hover.index, points.length) : 0

  return (
    <Box {...rest}>
      <Flex gap="sm">
        <Box position="relative" w="34px" flexShrink={0} h={plotHeight} aria-hidden>
          {GRID.map((line) => (
            <Text
              key={line}
              position="absolute"
              right={0}
              top={`${line}%`}
              transform="translateY(-50%)"
              fontSize="10.5px"
              color="ink.faint"
              sx={{ fontVariantNumeric: 'tabular-nums' }}
            >
              {formatValue(top * (1 - line / 100))}
            </Text>
          ))}
        </Box>
        <Box
          position="relative"
          flex={1}
          minW={0}
          h={plotHeight}
          role="img"
          aria-label={ariaLabel}
          onMouseMove={hover.onMouseMove}
          onMouseLeave={hover.onMouseLeave}
          cursor="crosshair"
        >
          {GRID.map((line) => (
            <Box
              key={line}
              position="absolute"
              left={0}
              right={0}
              top={`${line}%`}
              borderTopWidth="1px"
              borderColor="border.subtle"
              borderStyle={line === 100 ? 'solid' : 'dashed'}
            />
          ))}
          <Box
            as="svg"
            position="absolute"
            inset={0}
            w="full"
            h="full"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            overflow="visible"
          >
            <Box as="path" d={paths.area} fill="brand" fillOpacity={0.1} />
            <Box
              as="path"
              d={paths.line}
              fill="none"
              stroke="brand"
              strokeWidth={2}
              strokeLinejoin="round"
              strokeLinecap="round"
              sx={{ vectorEffect: 'non-scaling-stroke' }}
            />
          </Box>
          {hovered && (
            <>
              <Box
                position="absolute"
                top={0}
                bottom={0}
                left={`${hoveredX}%`}
                borderLeftWidth="1px"
                borderColor="ink.faint"
                pointerEvents="none"
              />
              {hovered.value !== null && (
                <Box
                  position="absolute"
                  left={`${hoveredX}%`}
                  top={`${chartY(hovered.value, top)}%`}
                  w="8px"
                  h="8px"
                  borderRadius="full"
                  bg="brand"
                  boxShadow="0 0 0 2px var(--chakra-colors-surface-paper)"
                  transform="translate(-50%, -50%)"
                  pointerEvents="none"
                />
              )}
              <Box
                position="absolute"
                top="-4px"
                left={hoveredX > 60 ? undefined : `calc(${hoveredX}% + 10px)`}
                right={hoveredX > 60 ? `calc(${100 - hoveredX}% + 10px)` : undefined}
                bg="surface.raised"
                borderWidth="1px"
                borderColor="border.subtle"
                borderRadius="md"
                boxShadow="md"
                px="sm"
                py="xs"
                pointerEvents="none"
                whiteSpace="nowrap"
                zIndex={1}
              >
                <Text fontSize="11px" color="ink.muted">
                  {formatTime(hovered.at)}
                </Text>
                <Text fontSize="13px" fontWeight={600} color="ink" sx={{ fontVariantNumeric: 'tabular-nums' }}>
                  {hovered.value === null ? 'No reading' : formatValue(hovered.value)}
                </Text>
              </Box>
            </>
          )}
        </Box>
      </Flex>
      {first && last && (
        <Flex justify="space-between" pl="calc(34px + var(--chakra-space-sm))" pt="xs" aria-hidden>
          <Text fontSize="10.5px" color="ink.faint">
            {formatTime(first.at)}
          </Text>
          <Text fontSize="10.5px" color="ink.faint">
            {formatTime(last.at)}
          </Text>
        </Flex>
      )}
    </Box>
  )
}
