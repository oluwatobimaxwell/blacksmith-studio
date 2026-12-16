import { Box, Flex } from '@chakra-ui/react'
import { Text } from '@blacksmith/ui-kit'
import { BOARD_FILTERS, type BoardFilter, type BoardFilterCounts } from '../hooks/use-board-filter'

interface BoardFiltersProps {
  active: BoardFilter
  counts: BoardFilterCounts
  onChange: (next: BoardFilter) => void
}

/** Counts that carry state wear it. Everything else is ink. */
const COUNT_TONE: Partial<Record<BoardFilter, string>> = {
  blocked: 'danger',
  review: 'warning',
}

/**
 * The board's status filters, set as one line of type.
 *
 *   All 5  ·  Blocked 1  ·  Needs review 2
 *
 * They were filled pills inside a filled grey band, stacked directly
 * under the segmented view tabs — two toggle vocabularies on top of
 * each other, and the only card left on a page that had otherwise gone
 * to hairlines. Weight marks the selection the same way it does on the
 * dashboard's stage line, so the board and the dashboard read as one
 * surface.
 *
 * A filter is only offered once it would select something: "Blocked 0"
 * from the first minute of a sprint is a control that does nothing and
 * one more thing for a newcomer to work out. `all` always stays — it is
 * the reset, not a filter — and so does whichever filter is active, or
 * clearing the last matching task would pull the selection out from
 * under the user.
 */
export function BoardFilters({ active, counts, onChange }: BoardFiltersProps) {
  const visible = BOARD_FILTERS.filter((f) => f.value === 'all' || f.value === active || counts[f.value] > 0)

  return (
    <Flex as="nav" aria-label="Filter sprint tasks" align="baseline" gap="sm" wrap="wrap" rowGap="xs">
      {visible.map((filter, index) => {
        const isActive = filter.value === active
        const count = counts[filter.value]
        return (
          <Flex key={filter.value} align="baseline" gap="sm">
            {index > 0 && (
              <Text as="span" color="ink.faint" fontSize="12px" aria-hidden>
                ·
              </Text>
            )}
            <Box
              as="button"
              type="button"
              onClick={() => onChange(filter.value)}
              aria-pressed={isActive}
              display="inline-flex"
              alignItems="baseline"
              gap="6px"
              fontSize="13.5px"
              fontWeight={isActive ? 600 : 400}
              color={isActive ? 'ink' : 'ink.muted'}
              transition="color 0.12s ease"
              _hover={{ color: 'ink' }}
              _focusVisible={{
                outline: '2px solid',
                outlineColor: 'accent',
                outlineOffset: '3px',
                borderRadius: 'xs',
              }}
            >
              {filter.label}
              <Text
                as="span"
                fontSize="12.5px"
                fontWeight={500}
                color={COUNT_TONE[filter.value] ?? (isActive ? 'ink.muted' : 'ink.faint')}
                sx={{ fontFeatureSettings: '"tnum"' }}
              >
                {count}
              </Text>
            </Box>
          </Flex>
        )
      })}
    </Flex>
  )
}
