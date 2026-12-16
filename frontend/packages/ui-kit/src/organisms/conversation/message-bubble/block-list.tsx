import { Box } from '@chakra-ui/react'
import { type ReactNode } from 'react'
import { Markdown } from '../../../molecules/markdown'
import { MentionChip, parseMentions } from '../mention'
import type { ContentBlock, ConversationMessage, Participant, ToolUseRenderer } from '../types'

export function BlockList({
  blocks,
  participants,
  renderToolUse,
  message,
}: {
  blocks: ContentBlock[]
  participants?: Record<string, Participant>
  renderToolUse?: ToolUseRenderer
  message: ConversationMessage
}): ReactNode {
  const mentionableSlugs = mentionableSlugsFromParticipants(participants)
  return (
    <>
      {blocks.map((block, i) => {
        if (block.type === 'text') {
          return (
            <Box
              key={i}
              fontSize="inherit"
              color="inherit"
              mb={i < blocks.length - 1 ? '8px' : '0'}
              display="flex"
              gap="xs"
            >
              <TextBlock text={block.text} participants={participants} mentionableSlugs={mentionableSlugs} />
            </Box>
          )
        }
        if (block.type === 'tool_use' && renderToolUse) {
          const rendered = renderToolUse(block, message)
          if (rendered == null) return null
          return (
            <Box key={i} mb={i < blocks.length - 1 ? '8px' : '0'}>
              {rendered}
            </Box>
          )
        }
        return null
      })}
    </>
  )
}

function TextBlock({
  text,
  participants,
  mentionableSlugs,
}: {
  text: string
  participants: Record<string, Participant> | undefined
  mentionableSlugs: Set<string>
}) {
  if (mentionableSlugs.size === 0) return <Markdown>{text}</Markdown>
  const segments = parseMentions(text, mentionableSlugs)
  if (segments.length <= 1) return <Markdown>{text}</Markdown>
  return (
    <>
      {segments.map((seg, idx) =>
        seg.type === 'text' ? (
          <Markdown key={idx}>{seg.text}</Markdown>
        ) : (
          <MentionChip key={idx} slug={seg.slug} participant={resolveParticipant(participants, seg.slug)} />
        ),
      )}
    </>
  )
}

function mentionableSlugsFromParticipants(participants: Record<string, Participant> | undefined): Set<string> {
  if (!participants) return new Set()
  const slugs = new Set<string>()
  for (const id of Object.keys(participants)) {
    if (id.startsWith('agent:')) slugs.add(id.slice('agent:'.length))
  }
  return slugs
}

function resolveParticipant(
  participants: Record<string, Participant> | undefined,
  slug: string,
): Participant | undefined {
  return participants?.[`agent:${slug}`]
}
