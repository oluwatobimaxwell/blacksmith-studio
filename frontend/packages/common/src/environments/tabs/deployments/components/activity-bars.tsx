import { Box } from '@chakra-ui/react'
import { Flex, Text, Tooltip } from '@blacksmith/ui-kit'
import pluralize from 'pluralize'
import type { ActivityDay } from '../utils/deploy-activity'

/** The tallest bar's height, in pixels; a day with no deploys keeps a sliver so the row reads as days. */
const HEIGHT = 56

/** The last month of deploys as a bar a day, today at the right: green for those that went live, red for those that
 *  failed, grey for the rest, each day's counts on hover. */
export function ActivityBars({ days }: { days: ActivityDay[] }) {
  const most = Math.max(1, ...days.map((day) => day.live + day.failed + day.other))
  const total = days.reduce((sum, day) => sum + day.live + day.failed + day.other, 0)
  return (
    <Flex direction="column" gap="xs">
      <Flex
        role="img"
        aria-label={`${pluralize('deploy', total, true)} over the last ${days.length} days`}
        align="flex-end"
        gap="3px"
        h={`${HEIGHT}px`}
      >
        {days.map((day) => {
          const count = day.live + day.failed + day.other
          const part = (value: number) => `${(value / most) * HEIGHT}px`
          return (
            <Tooltip
              key={day.key}
              label={`${day.label}: ${count ? `${day.live} live, ${day.failed} failed` : 'no deploys'}`}
              openDelay={150}
            >
              <Flex
                direction="column-reverse"
                flex={1}
                h="full"
                justify="flex-start"
                borderRadius="2px"
                overflow="hidden"
              >
                {count === 0 ? (
                  <Box h="3px" bg="surface.subtle" borderRadius="2px" />
                ) : (
                  <>
                    <Box h={part(day.live)} bg="success" />
                    <Box h={part(day.other)} bg="ink.faint" />
                    <Box h={part(day.failed)} bg="danger" />
                  </>
                )}
              </Flex>
            </Tooltip>
          )
        })}
      </Flex>
      <Flex justify="space-between">
        <Text as="span" fontSize="11px" color="ink.faint">
          {days.length} days ago
        </Text>
        <Text as="span" fontSize="11px" color="ink.faint">
          Today
        </Text>
      </Flex>
    </Flex>
  )
}
