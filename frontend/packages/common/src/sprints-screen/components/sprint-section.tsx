import type { ReactNode } from 'react'
import { Badge, Flex, Heading, Text } from '@blacksmith/ui-kit'

interface SprintSectionProps {
  eyebrow: string
  title: string
  description?: string
  /** Optional count chip next to the title — usually the section's row count. */
  count?: number
  children: ReactNode
}

/**
 * Eyebrow + heading + intro block grouping a slice of the sprint list
 * (e.g. "Active" vs "Upcoming", or "Past" vs "Archived"). Pure
 * presentational — the caller decides what rows go in.
 */
export function SprintSection({ eyebrow, title, description, count, children }: SprintSectionProps) {
  return (
    <Flex direction="column" gap="md" as="section">
      <Flex direction="column" gap="sm">
        <Text variant="eyebrow" fontSize="10px" color="ink.faint" letterSpacing="0.1em">
          {eyebrow}
        </Text>
        <Flex align="center" gap="sm">
          <Heading size="sm" letterSpacing="-0.01em">
            {title}
          </Heading>
          {typeof count === 'number' && count > 0 && (
            <Badge intent="neutral" size="sm">
              {count}
            </Badge>
          )}
        </Flex>
        {description && (
          <Text fontSize="13px" color="ink.muted">
            {description}
          </Text>
        )}
      </Flex>
      {children}
    </Flex>
  )
}
