import { Shapes } from 'lucide-react'
import { Flex, Text } from '../../atoms'
import { ChatCard, ChatCardAction } from '../chat-card'
import { VersionChip } from '../version-chip'

export interface CanvasCardProps {
  title: string
  summary?: string
  /** Which version of the view this is; only a later one is marked. */
  version?: number
  /** The view is still on its way. The card shows it is being drawn,
   *  with `summary` as the line of progress, and cannot be opened. */
  isDrawing?: boolean
  onOpen?: () => void
}

/**
 * How an agent-authored view sits in the conversation before anyone
 * opens it.
 *
 * A card rather than a live frame: nothing in a canvas executes until
 * the reader asks for it, so scrollback never accumulates running
 * documents, and a thread stays readable at a glance. The live
 * miniature (`CanvasPreview`) is for a page that is *about* the view,
 * a ticket or a sprint, not for a conversation passing it by.
 *
 * The "runs sandboxed" line is not decoration. A generated view is the
 * one thing in the product a stranger wrote, and saying so at every
 * entry point is what keeps it from being mistaken for our own UI.
 */
export function CanvasCard({ title, summary, version, isDrawing = false, onOpen }: CanvasCardProps) {
  const canOpen = !isDrawing && !!onOpen
  return (
    <ChatCard
      icon={Shapes}
      title={
        <Flex align="center" gap="sm" minW={0}>
          <Text as="span" color="inherit" noOfLines={1}>
            {title}
          </Text>
          {version !== undefined && version > 1 && <VersionChip version={version} />}
        </Flex>
      }
      description={summary}
      aria-busy={isDrawing || undefined}
      footer={
        <>
          <Text fontSize="12px" color="ink.faint" mr="auto">
            {isDrawing ? 'Generated view · drawing…' : 'Generated view · runs sandboxed'}
          </Text>
          {canOpen && (
            <ChatCardAction variant="primary" onClick={onOpen}>
              Open
            </ChatCardAction>
          )}
        </>
      }
    />
  )
}
