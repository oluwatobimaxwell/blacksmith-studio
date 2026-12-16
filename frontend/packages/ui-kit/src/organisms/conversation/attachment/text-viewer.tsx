import { Box } from '@chakra-ui/react'
import { Markdown } from '../../../molecules/markdown'
import { useFetchedFile } from './use-fetched-file'
import { codeLanguageFor, formatBytes } from './utils'
import { UNREADABLE_FILE } from './viewer-problem'
import { ViewerSheet } from './viewer-sheet'
import { ViewerSheetStatus } from './viewer-sheet-status'
import type { ConversationAttachment } from '../types'

const MAX_INLINE_PREVIEW_BYTES = 1024 * 1024 // 1 MB

type ViewerMode = 'markdown' | 'code' | 'text'

interface TextViewerProps {
  attachment: ConversationAttachment
  src: string
  mode: ViewerMode
}

/**
 * Fetches a text-shaped attachment (Markdown, source code, plain
 * text) and renders it inline. Markdown is rendered via the kit's
 * `Markdown` component; code is wrapped in a fenced code block so
 * the same renderer handles it (with `language-*` className for any
 * future syntax highlighter). Plain text falls back to a `<pre>`.
 *
 * Files above `MAX_INLINE_PREVIEW_BYTES` are not fetched: the sheet
 * says it is too large to show, and the download sits wherever the
 * viewer is opened from.
 */
export function TextViewer({ attachment, src, mode }: TextViewerProps) {
  const tooLarge = attachment.size !== undefined && attachment.size > MAX_INLINE_PREVIEW_BYTES
  const state = useFetchedFile<string>(src, 'text', !tooLarge)

  return (
    <ViewerSheet>
      {tooLarge ? (
        <ViewerSheetStatus
          problem={`Too large to show here (${formatBytes(attachment.size)}). Download it to open it.`}
        />
      ) : state.status === 'ready' ? (
        <ContentRenderer mode={mode} content={state.data} attachmentName={attachment.name} />
      ) : (
        <ViewerSheetStatus problem={state.status === 'error' ? UNREADABLE_FILE : undefined} />
      )}
    </ViewerSheet>
  )
}

function ContentRenderer({
  mode,
  content,
  attachmentName,
}: {
  mode: ViewerMode
  content: string
  attachmentName: string
}) {
  if (mode === 'markdown') {
    return <Markdown>{content}</Markdown>
  }
  if (mode === 'code') {
    const lang = codeLanguageFor(attachmentName) ?? ''
    const fence = lang ? `\`\`\`${lang}\n${content}\n\`\`\`` : `\`\`\`\n${content}\n\`\`\``
    return <Markdown>{fence}</Markdown>
  }
  return (
    <Box
      as="pre"
      fontFamily="mono"
      fontSize="13px"
      lineHeight="1.6"
      whiteSpace="pre-wrap"
      wordBreak="break-word"
      color="ink"
      m={0}
    >
      {content}
    </Box>
  )
}
