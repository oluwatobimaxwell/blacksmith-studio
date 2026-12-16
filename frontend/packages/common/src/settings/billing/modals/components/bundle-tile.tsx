import { CheckCircle2 } from 'lucide-react'
import { Box, Flex } from '@chakra-ui/react'
import { Text } from '@blacksmith/ui-kit'
import { SelectableTile } from './selectable-tile'

interface BundleTileProps {
  /** The headline: a credit count, or a word for the custom tile. */
  title: string
  /** Under it: "credits · $5", or what the custom tile does. */
  detail: string
  /** How long it tends to last, as a hedge, not a promise. */
  guidance?: string
  /** A figure, set in the mono face; false for a word. */
  isFigure?: boolean
  isSelected: boolean
  isDisabled?: boolean
  onSelect: () => void
}

/** One amount to buy, as a finished choice. */
export function BundleTile({
  title,
  detail,
  guidance,
  isFigure = true,
  isSelected,
  isDisabled,
  onSelect,
}: BundleTileProps) {
  return (
    <SelectableTile
      isSelected={isSelected}
      isDisabled={isDisabled}
      onSelect={onSelect}
      flexDirection="column"
      alignItems="stretch"
      gap="xs"
      minH="128px"
    >
      <Flex justify="space-between" align="flex-start" gap="sm">
        <Text
          as="span"
          fontFamily={isFigure ? 'mono' : 'heading'}
          fontWeight={600}
          fontSize="22px"
          lineHeight="1.1"
          letterSpacing="-0.01em"
        >
          {title}
        </Text>
        <Box color={isSelected ? 'ink' : 'transparent'} flexShrink={0} aria-hidden>
          <CheckCircle2 size={18} />
        </Box>
      </Flex>
      <Text as="span" fontSize="13px" color="ink.muted">
        {detail}
      </Text>
      {guidance && (
        <Text as="span" fontSize="12px" color="ink.subtle" mt="auto" pt="sm">
          {guidance}
        </Text>
      )}
    </SelectableTile>
  )
}
