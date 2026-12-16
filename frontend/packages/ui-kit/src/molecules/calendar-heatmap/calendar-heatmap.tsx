import { Fragment, useMemo, type ReactElement, type ReactNode } from 'react'
import { Box, Flex, Grid } from '@chakra-ui/react'
import { Text } from '../../atoms/text'
import { HeatmapLegend } from './heatmap-legend'
import { buildHeatmapWeeks, heatLevel, monthLabels } from './utils'

export interface CalendarHeatmapDay {
  /** `YYYY-MM-DD`. */
  date: string
  count: number
}

export interface CalendarHeatmapProps {
  /** The Monday the first column starts on, `YYYY-MM-DD`. */
  startsOn: string
  /** The last day with a value, `YYYY-MM-DD`. Later days in its week stay blank. */
  endsOn: string
  /** Days with anything on them; every other day counts as none. */
  days: CalendarHeatmapDay[]
  /** What the whole grid says, for screen readers. */
  label: string
  /** The hover text for one day. */
  describeDay: (day: CalendarHeatmapDay) => string
  /** Wraps a day's cell, for a card that says more about it. The grid
   *  then reads as a group of days rather than one picture. */
  renderDay?: (day: CalendarHeatmapDay, cell: ReactElement) => ReactNode
}

const CELL = '12px'
const GAP = '3px'
const DAY_LABELS = ['Mon', '', 'Wed', '', 'Fri', '', '']

/** A year of days as a grid of weeks, darker the more each day holds,
 *  with month names along the top and a legend below. Scrolls sideways
 *  in a narrow column rather than shrinking the days. */
export function CalendarHeatmap({ startsOn, endsOn, days, label, describeDay, renderDay }: CalendarHeatmapProps) {
  const weeks = useMemo(
    () => buildHeatmapWeeks(startsOn, endsOn, new Map(days.map((day) => [day.date, day.count]))),
    [startsOn, endsOn, days],
  )
  const months = useMemo(() => monthLabels(weeks), [weeks])

  return (
    <Flex direction="column" gap="sm">
      <Box overflowX="auto" pb="xs">
        <Flex gap="sm" w="max-content">
          <Grid templateRows={`14px repeat(7, ${CELL})`} rowGap={GAP} aria-hidden>
            {['', ...DAY_LABELS].map((day, index) => (
              <Text key={index} as="span" fontFamily="mono" fontSize="10px" lineHeight={CELL} color="ink.faint">
                {day}
              </Text>
            ))}
          </Grid>
          <Flex direction="column" gap={GAP}>
            <Grid templateColumns={`repeat(${weeks.length}, ${CELL})`} columnGap={GAP} h="14px" aria-hidden>
              {months.map((month, index) => (
                <Text key={index} as="span" fontFamily="mono" fontSize="10px" whiteSpace="nowrap" color="ink.faint">
                  {month}
                </Text>
              ))}
            </Grid>
            <Grid
              role={renderDay ? 'group' : 'img'}
              aria-label={label}
              templateRows={`repeat(7, ${CELL})`}
              autoFlow="column"
              autoColumns={CELL}
              gap={GAP}
            >
              {weeks.flat().map((day) => {
                const cell = (
                  <Box
                    boxSize={CELL}
                    borderRadius="3px"
                    bg={day.isAfterEnd ? 'transparent' : `heat.${heatLevel(day.count)}`}
                    title={day.isAfterEnd || renderDay ? undefined : describeDay(day)}
                  />
                )
                return <Fragment key={day.date}>{renderDay && !day.isAfterEnd ? renderDay(day, cell) : cell}</Fragment>
              })}
            </Grid>
          </Flex>
        </Flex>
      </Box>
      <HeatmapLegend />
    </Flex>
  )
}
