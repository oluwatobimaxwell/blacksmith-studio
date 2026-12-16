import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Box, Grid } from '@chakra-ui/react'
import { Button } from '../../atoms/button'
import { Flex } from '../../atoms/flex'
import { IconButton } from '../../atoms/icon-button'
import { Surface } from '../../atoms/surface'
import { Text } from '../../atoms/text'
import { DOW_LABELS, addDays, formatMonthHeader, getCalendarDays, isSameDay, parseIso, toIso } from './utils'
import { quietFocusRing } from '../../theme/utils/quiet-focus-ring'

export interface DatePreset {
  label: string
  /** ISO `YYYY-MM-DD` or a function returning a fresh date. */
  value: string | (() => Date)
}

const TODAY_FN = () => new Date()
const TOMORROW_FN = () => addDays(new Date(), 1)
const NEXT_WEEK_FN = () => addDays(new Date(), 7)

export const DEFAULT_PRESETS: DatePreset[] = [
  { label: 'Today', value: TODAY_FN },
  { label: 'Tomorrow', value: TOMORROW_FN },
  { label: 'Next week', value: NEXT_WEEK_FN },
]

export interface CalendarProps {
  /** ISO `YYYY-MM-DD` or null. */
  value: string | null
  /** Fires with ISO string when a day is picked, or null when cleared. */
  onChange: (next: string | null) => void
  /** Quick-pick buttons. Default: Today / Tomorrow / Next week.
   *  Pass `[]` to hide. */
  presets?: DatePreset[]
  /** Show the "Clear" button when there's a value. Defaults to true. */
  allowClear?: boolean
  /** Optional inclusive bounds (`YYYY-MM-DD`). */
  minDate?: string
  maxDate?: string
}

export function Calendar({
  value,
  onChange,
  presets = DEFAULT_PRESETS,
  allowClear = true,
  minDate,
  maxDate,
}: CalendarProps) {
  const today = useMemo(() => new Date(), [])
  const selected = parseIso(value)
  const min = parseIso(minDate)
  const max = parseIso(maxDate)

  // Display month tracks navigation — defaults to the selected month
  // (or today's month if nothing selected).
  const [cursor, setCursor] = useState(() => {
    const anchor = selected ?? today
    return { year: anchor.getFullYear(), month: anchor.getMonth() }
  })

  const days = useMemo(() => getCalendarDays(cursor.year, cursor.month), [cursor.year, cursor.month])

  const stepMonth = (delta: number) => {
    const m = cursor.month + delta
    setCursor({
      year: cursor.year + Math.floor(m / 12),
      month: ((m % 12) + 12) % 12,
    })
  }

  const isDayDisabled = (d: Date) => {
    if (min && d < min) return true
    if (max && d > max) return true
    return false
  }

  const pickDay = (d: Date) => {
    if (isDayDisabled(d)) return
    onChange(toIso(d))
  }

  const pickPreset = (preset: DatePreset) => {
    const next = typeof preset.value === 'function' ? toIso(preset.value()) : preset.value
    onChange(next)
    // Jump the cursor to the picked date's month so the day is visible.
    const parsed = parseIso(next)
    if (parsed) {
      setCursor({ year: parsed.getFullYear(), month: parsed.getMonth() })
    }
  }

  return (
    <Surface borderRadius="md" p="md" w="280px">
      <Flex align="center" justify="space-between" mb="sm">
        <Text fontSize="13px" fontWeight={600} color="ink">
          {formatMonthHeader(cursor.year, cursor.month)}
        </Text>
        <Flex gap="sm">
          <IconButton
            aria-label="Previous month"
            icon={<ChevronLeft size={14} aria-hidden />}
            variant="ghost"
            size="xs"
            onClick={() => stepMonth(-1)}
          />
          <IconButton
            aria-label="Next month"
            icon={<ChevronRight size={14} aria-hidden />}
            variant="ghost"
            size="xs"
            onClick={() => stepMonth(1)}
          />
        </Flex>
      </Flex>

      <Grid templateColumns="repeat(7, 1fr)" gap="sm" mb="sm">
        {DOW_LABELS.map((d, i) => (
          <Text
            // index-keyed because DOW_LABELS has duplicates (e.g. 'T').
            key={i}
            as="span"
            fontSize="10px"
            color="ink.faint"
            textAlign="center"
            fontWeight={600}
            letterSpacing="wider"
            textTransform="uppercase"
          >
            {d}
          </Text>
        ))}
      </Grid>

      <Grid templateColumns="repeat(7, 1fr)" gap="sm">
        {days.map((d) => {
          const inMonth = d.getMonth() === cursor.month
          const isToday = isSameDay(d, today)
          const isSelected = selected != null && isSameDay(d, selected)
          const disabled = isDayDisabled(d)
          return (
            <Box
              key={d.toISOString()}
              as="button"
              type="button"
              h="32px"
              borderRadius="sm"
              fontSize="12.5px"
              fontWeight={isSelected ? 600 : 500}
              color={isSelected ? 'surface.paper' : inMonth ? 'ink' : 'ink.faint'}
              bg={isSelected ? 'ink' : 'transparent'}
              border={isToday && !isSelected ? '1px solid' : '1px solid'}
              borderColor={isToday && !isSelected ? 'border' : 'transparent'}
              cursor={disabled ? 'not-allowed' : 'pointer'}
              opacity={disabled ? 0.35 : 1}
              transition="background-color 0.12s ease, color 0.12s ease"
              _hover={isSelected || disabled ? undefined : { bg: 'surface.subtle' }}
              _focusVisible={quietFocusRing}
              onClick={() => pickDay(d)}
              disabled={disabled}
              aria-label={d.toDateString()}
              aria-pressed={isSelected}
            >
              {d.getDate()}
            </Box>
          )
        })}
      </Grid>

      {(presets.length > 0 || (allowClear && value)) && (
        <Flex align="center" gap="sm" wrap="wrap" mt="sm" pt="sm" borderTop="1px solid" borderColor="border.subtle">
          {presets.map((p) => (
            <Button key={p.label} variant="subtle" size="sm" onClick={() => pickPreset(p)}>
              {p.label}
            </Button>
          ))}
          {allowClear && value && (
            <Button variant="subtle" size="sm" color="ink.muted" ml="auto" onClick={() => onChange(null)}>
              Clear
            </Button>
          )}
        </Flex>
      )}
    </Surface>
  )
}
