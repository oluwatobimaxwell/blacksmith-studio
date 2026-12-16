import { Fragment } from 'react'
import { Flex, Text } from '@blacksmith/ui-kit'
import { KIND_LABEL } from '../../queries/search'
import type { RowHit } from '../types'
import { relativeTime, trailSegments } from '../utils'

interface ContextTrailProps {
  hit: RowHit
  /** Drop the timestamp where the row already carries one. */
  withTime?: boolean
}

/**
 * Kind first, then where it lives, then when it moved. The kind leads
 * because in a federated list the first question a title raises is
 * "what am I looking at" — and two objects of different kinds can
 * legitimately share a name.
 */
export function ContextTrail({ hit, withTime = true }: ContextTrailProps) {
  const segments = trailSegments(hit.trail)
  const time = withTime ? relativeTime(hit.updatedAt) : null
  const parts = [KIND_LABEL[hit.kind], ...segments, ...(time ? [time] : [])]

  return (
    <Flex align="center" gap="xs" minW={0} overflow="hidden">
      {parts.map((part, index) => (
        <Fragment key={`${part}-${index}`}>
          {index > 0 && (
            <Text as="span" fontSize="11px" color="ink.faint" flexShrink={0}>
              ·
            </Text>
          )}
          <Text
            as="span"
            fontSize="11.5px"
            color={index === 0 ? 'ink.muted' : 'ink.faint'}
            fontWeight={index === 0 ? 500 : 400}
            whiteSpace="nowrap"
            overflow="hidden"
            textOverflow="ellipsis"
          >
            {part}
          </Text>
        </Fragment>
      ))}
    </Flex>
  )
}
