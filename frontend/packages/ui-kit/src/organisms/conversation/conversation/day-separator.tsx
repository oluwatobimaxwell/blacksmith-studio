import { Box, HStack } from '@chakra-ui/react'
import { Text } from '../../../atoms/text'
import { formatDayLabel } from './utils/format-day-label'

/** Where a new day starts in the thread: a hairline with the day on it. */
export function DaySeparator({ at }: { at: string }) {
  const label = formatDayLabel(at)
  return (
    <HStack gap="md" py="xs" role="separator" aria-label={label}>
      <Box flex={1} h="1px" bg="border.subtle" />
      <Text as="span" variant="eyebrow" fontSize="10px" color="ink.faint" letterSpacing="0.08em">
        {label}
      </Text>
      <Box flex={1} h="1px" bg="border.subtle" />
    </HStack>
  )
}
