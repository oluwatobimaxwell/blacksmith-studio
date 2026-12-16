import { Flex } from '@chakra-ui/react'
import { Text } from '@blacksmith/ui-kit'
import type { StackHalf } from '../../utils'
import { MarkTile } from './mark-tile'

interface ProjectStackProps {
  halves: StackHalf[]
  /** Dropped where a heading above it already says what this is. */
  heading?: string
}

/**
 * What the project is written in, one row per half.
 *
 * An apprentice on a guided build chose a shape and a backend in a
 * dropdown weeks ago and has never seen either word since. The tree
 * beside this shows them `apps/` or `prisma/` and leaves them to work
 * out what that makes their project.
 *
 * The logo carries the row. It is the part somebody recognises before
 * they have read anything, which is the whole job here: this block is
 * scanned on the way past rather than read. Then the framework, then
 * what came with it in one muted line — wanted only by somebody
 * looking for the library that owns a file they just opened, and
 * looked for on purpose.
 *
 * Which half it is sits at the end of the name row rather than in a
 * gutter of its own. `Backend` is the least interesting word on the
 * line and a left column of them would be the first thing read.
 */
export function ProjectStack({ halves, heading }: ProjectStackProps) {
  if (halves.length === 0) return null

  return (
    <Flex direction="column" gap="md">
      {heading && (
        <Text variant="eyebrow" fontSize="10px" color="ink.faint">
          {heading}
        </Text>
      )}
      {halves.map((half) => (
        <Flex key={half.role} gap="md" align="center">
          <MarkTile value={half.value} />
          <Flex direction="column" gap="1px" minW={0}>
            <Flex align="baseline" gap="sm">
              <Text fontSize="13.5px" fontWeight={600} color="ink">
                {half.name}
              </Text>
              <Text as="span" fontSize="11px" color="ink.faint">
                {half.role}
              </Text>
            </Flex>
            <Text fontSize="12px" color="ink.muted" lineHeight="1.5">
              {half.detail}
            </Text>
          </Flex>
        </Flex>
      ))}
    </Flex>
  )
}
