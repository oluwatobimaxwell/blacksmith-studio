import type { ReactNode } from 'react'
import { Flex } from '@chakra-ui/react'
import { Text } from '@blacksmith/ui-kit'
import type { DesignNoteTally } from '../../design/utils/design-note-tally'
import { NoteTallyParts } from '../../design/components/design-notes/note-tally-parts'
import { REVIEWING_LINE } from '../utils/reviewing-row-looks'
import { OpeningRow } from './opening-row'

interface Props {
  icon: ReactNode
  title: string
  tally: DesignNoteTally
  /** The latest verdict, said in its place once no note is left to resolve. */
  verdict?: { label: string; color: string } | null
  /** Opens the notes in the Reviews tab. */
  onOpen: (() => void) | null
}

/** One line of the pull request on a review's notes: where the ones not yet resolved stand, or the verdict once none
 *  are, and how many are resolved. */
export function ReviewNotesStrip({ icon, title, tally, verdict = null, onOpen }: Props) {
  const isSettled = tally.resolved === tally.total
  return (
    <OpeningRow look={REVIEWING_LINE} gap="sm" label={`${title}, open the notes`} onOpen={onOpen}>
      <Flex color="ink.faint" flexShrink={0}>
        {icon}
      </Flex>
      <Text fontSize="12.5px" fontWeight={600} color="ink" flex={1} minW={0} noOfLines={1}>
        {title}
      </Text>
      {isSettled && verdict ? (
        <Text fontSize="12px" color={verdict.color}>
          {verdict.label}
        </Text>
      ) : (
        tally.total > 0 && <NoteTallyParts tally={tally} />
      )}
      {tally.total > 0 && (
        <Text
          fontSize="11.5px"
          fontFamily="mono"
          color="ink.faint"
          aria-label={`${tally.resolved} of ${tally.total} resolved`}
        >
          {tally.resolved}/{tally.total}
        </Text>
      )}
    </OpeningRow>
  )
}
