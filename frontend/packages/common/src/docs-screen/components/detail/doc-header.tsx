import type { ReactNode } from 'react'
import { Box, HStack } from '@chakra-ui/react'
import { Divider, Flex, Heading, Text } from '@blacksmith/ui-kit'
import type { ProjectDocument } from '@blacksmith/api'
import { formatRelativeTime } from '../../utils'
import { MetaDot } from '../../../meta-dot'
import { DocByline } from './doc-byline'

interface DocHeaderProps {
  doc: ProjectDocument
  /** Managing the document — sits on the title's line, where the
   *  reader is already looking and out of the body's way. */
  actions?: ReactNode
  /** The line of who wrote it and when. Off where a details panel beside the doc says so. */
  showMeta?: boolean
}

/** Eyebrow, title, summary, then one line saying who wrote it and
 *  when, ruled off from the document that follows. */
export function DocHeader({ doc, actions, showMeta = true }: DocHeaderProps) {
  return (
    <Flex direction="column" gap="lg" as="header">
      <Flex direction="column" gap="sm">
        <Text
          as="span"
          fontFamily="mono"
          fontSize="11px"
          fontWeight={600}
          textTransform="uppercase"
          letterSpacing="0.1em"
          color="accent.text"
        >
          {doc.kind_display}
        </Text>

        <Flex align="flex-start" justify="space-between" gap="lg">
          <Heading
            as="h1"
            fontSize={{ base: '28px', md: '36px' }}
            letterSpacing="-0.025em"
            lineHeight="1.12"
            maxW="22ch"
          >
            {doc.title}
          </Heading>
          {actions && <Box flexShrink={0}>{actions}</Box>}
        </Flex>

        {doc.summary && (
          <Text fontSize="16.5px" color="ink.muted" lineHeight="1.6" maxW="60ch" mt="xs">
            {doc.summary}
          </Text>
        )}
      </Flex>

      {showMeta && <DocMetaStrip doc={doc} />}
    </Flex>
  )
}

function DocMetaStrip({ doc }: { doc: ProjectDocument }) {
  const updated = formatRelativeTime(doc.updated_at)
  const lastRead = formatRelativeTime(doc.last_read_at)
  const hasAuthor = !!doc.created_by_agent_slug || !!doc.created_by
  if (!updated && !lastRead && !hasAuthor) return null

  return (
    <Box>
      <Flex
        align="center"
        gap="md"
        wrap="wrap"
        pb="lg"
        color="ink.faint"
        fontSize="11.5px"
        fontFamily="mono"
        letterSpacing="0.02em"
      >
        {hasAuthor && <DocByline doc={doc} size="md" />}
        {hasAuthor && (updated || lastRead) && <MetaDot />}
        <HStack spacing="md">
          {updated && <Text as="span">Updated {updated}</Text>}
          {updated && lastRead && <MetaDot />}
          {lastRead && <Text as="span">You read {lastRead}</Text>}
        </HStack>
      </Flex>
      <Divider borderColor="border.subtle" />
    </Box>
  )
}
