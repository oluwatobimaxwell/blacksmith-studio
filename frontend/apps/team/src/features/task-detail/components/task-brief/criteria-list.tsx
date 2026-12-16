import { memo } from 'react'
import { Box } from '@chakra-ui/react'
import { Flex, Markdown, Surface, Text } from '@blacksmith/ui-kit'
import { Criterion } from './criterion'

interface CriteriaListProps {
  items: string[]
  /** Rendered when the section had no bullets to parse. */
  fallback: string
}

/**
 * What has to be true before this task is finished.
 *
 * The strongest object in the brief, because it is the only part of it
 * that is a contract. It used to render as markdown checkboxes at the
 * same weight as the prose either side — dead controls that looked
 * like live ones, offering to be ticked and doing nothing when they
 * were. Nothing here pretends to hold state: these are numbered
 * conditions, and the numbers are what people quote in review.
 */
export const CriteriaList = memo(function CriteriaList({ items, fallback }: CriteriaListProps) {
  return (
    <Surface as="section" borderRadius="md" p={0}>
      <Flex align="center" justify="space-between" gap="md" px="lg" pt="md" pb="sm">
        <Text as="h2" variant="eyebrow">
          Acceptance criteria
        </Text>
        {items.length > 0 && (
          <Text as="span" fontFamily="mono" fontSize="11px" color="ink.faint" flexShrink={0}>
            {items.length}
          </Text>
        )}
      </Flex>

      <Text as="p" px="lg" pb="md" fontSize="12.5px" color="ink.faint">
        All of these have to be true before the task can be called done.
      </Text>

      {items.length > 0 ? (
        <Box as="ol" listStyleType="none">
          {items.map((item, i) => (
            <Criterion key={item} index={i + 1} text={item} />
          ))}
        </Box>
      ) : (
        <Box px="lg" pb="lg" fontSize="14.5px" color="ink.subtle">
          <Markdown>{fallback}</Markdown>
        </Box>
      )}
    </Surface>
  )
})
