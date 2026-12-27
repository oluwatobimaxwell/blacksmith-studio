import { AlertCircle } from 'lucide-react'
import { Box, Grid } from '@chakra-ui/react'
import { Badge, Flex, Text } from '@blacksmith/ui-kit'
import type { QaCase } from '@blacksmith/api'
import type { QaCaseActions } from './hooks/use-qa-case-actions'
import { QaMarkActions } from './qa-mark-actions'
import { QaMarker } from './qa-marker'
import { QaResultMark } from './qa-result-mark'
import { QaWhen } from './qa-when'
import { QA_CASE_COLUMNS } from './utils/qa-case-columns'

interface Props {
  qaCase: QaCase
  /** Where it sits in the run order, from 1. */
  position: number
  canMark: boolean
  /** Names the ticket the case checks: in a chat's list, where cases for several tickets sit together. */
  showsTicket: boolean
  actions: QaCaseActions
  isSelected: boolean
  onSelect: (caseId: string) => void
}

/** One test case as a row of the list, its columns lined up with every other row's: its number and result, what it
 *  checks, with the ticket it checks in a chat that works several, and why it failed under it, who marked it and when, and the pass or fail control. Opens whole with a click,
 *  where the rest of it is. */
export function QaCaseRow({ qaCase, position, canMark, showsTicket, actions, isSelected, onSelect }: Props) {
  return (
    <Grid
      role="button"
      tabIndex={0}
      onClick={() => onSelect(qaCase.id)}
      onKeyDown={(event) => {
        if (event.target !== event.currentTarget) return
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          onSelect(qaCase.id)
        }
      }}
      templateColumns={QA_CASE_COLUMNS}
      alignItems="center"
      columnGap={{ base: 'sm', md: 'md' }}
      px={{ base: 'md', md: 'lg' }}
      py="sm"
      minH="48px"
      borderTopWidth="1px"
      borderColor="border.subtle"
      cursor="pointer"
      position="relative"
      bg={isSelected ? 'surface.subtle' : undefined}
      transition="background-color 0.12s ease"
      _hover={{ bg: 'surface.subtle' }}
      _focusVisible={{ outline: '2px solid', outlineColor: 'accent', outlineOffset: '-2px' }}
      _before={
        isSelected
          ? { content: '""', position: 'absolute', left: 0, top: 0, bottom: 0, w: '2px', bg: 'brand' }
          : undefined
      }
    >
      <Text
        as="span"
        textAlign="right"
        fontFamily="mono"
        fontSize="11px"
        color="ink.faint"
        sx={{ fontVariantNumeric: 'tabular-nums' }}
      >
        {position}
      </Text>
      <QaResultMark result={qaCase.result} />
      <Flex direction="column" gap="2px" minW={0}>
        <Flex align="center" gap="sm" minW={0}>
          <Text as="span" fontSize="13.5px" color="ink" noOfLines={1} minW={0}>
            {qaCase.title}
          </Text>
          {showsTicket && qaCase.ticket_code && (
            <Badge size="sm" fontFamily="mono" flexShrink={0} title={`Checks ${qaCase.ticket_code}`}>
              {qaCase.ticket_code}
            </Badge>
          )}
        </Flex>
        {qaCase.result === 'failed' && qaCase.note && (
          <Flex gap="xs" align="center" color="danger" minW={0}>
            <AlertCircle size={12} aria-hidden />
            <Text as="span" fontSize="12px" color="danger" noOfLines={1}>
              {qaCase.note}
            </Text>
          </Flex>
        )}
      </Flex>
      <Text as="span" display={{ base: 'none', md: 'block' }} fontSize="12px" color="ink.faint" noOfLines={1} minW={0}>
        {qaCase.marked_by || qaCase.marked_by_agent_slug ? (
          <>
            <QaMarker person={qaCase.marked_by} agentSlug={qaCase.marked_by_agent_slug} /> ·{' '}
            <QaWhen at={qaCase.marked_at} />
          </>
        ) : (
          'Not tested'
        )}
      </Text>
      <Box onClick={(event) => event.stopPropagation()}>
        {canMark && <QaMarkActions actions={actions} qaCase={qaCase} />}
      </Box>
    </Grid>
  )
}
