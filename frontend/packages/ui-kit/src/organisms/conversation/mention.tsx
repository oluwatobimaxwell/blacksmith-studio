import { Box } from '@chakra-ui/react'
import type { Participant } from './types'

export interface MentionSegment {
  type: 'mention'
  slug: string
}

export interface TextSegment {
  type: 'text'
  text: string
}

export type RichTextSegment = TextSegment | MentionSegment

const MENTION_PATTERN = /@([a-z][a-z0-9_]*)/gi

export function parseMentions(text: string, knownSlugs: Set<string>): RichTextSegment[] {
  if (!text) return []
  const segments: RichTextSegment[] = []
  let lastIndex = 0
  MENTION_PATTERN.lastIndex = 0
  let match: RegExpExecArray | null
  while ((match = MENTION_PATTERN.exec(text)) !== null) {
    const captured = match[1]
    if (!captured) continue
    const slug = captured.toLowerCase()
    if (!knownSlugs.has(slug)) continue
    if (match.index > lastIndex) {
      segments.push({
        type: 'text',
        text: text.slice(lastIndex, match.index),
      })
    }
    segments.push({ type: 'mention', slug })
    lastIndex = match.index + match[0].length
  }
  if (lastIndex < text.length) {
    segments.push({ type: 'text', text: text.slice(lastIndex) })
  }
  return segments
}

export function MentionChip({ participant, slug }: { participant: Participant | undefined; slug: string }) {
  const label = participant?.name ?? slug
  return (
    <Box
      as="span"
      display="inline-flex"
      alignItems="center"
      gap="2px"
      bg="accent.soft"
      color="accent.text"
      borderRadius="4px"
      px="6px"
      py="1px"
      fontSize="13px"
      fontWeight={600}
      lineHeight="1.3"
      verticalAlign="baseline"
      mx="1px"
    >
      <Box as="span" opacity={0.7} fontWeight={500}>
        @
      </Box>
      {label}
    </Box>
  )
}
