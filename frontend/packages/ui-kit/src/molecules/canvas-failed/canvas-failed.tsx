import { RefreshCw, ImageOff } from 'lucide-react'
import { ChatCard, ChatCardAction } from '../chat-card'

export interface CanvasFailedProps {
  /** What the view was going to be, as the agent named it. */
  title?: string
  /** Asks the teammate to draw it again. Omitted where retrying isn't
   *  the reader's to do. */
  onRetry?: () => void
  isRetrying?: boolean
}

/**
 * The place where a view was going to be, and isn't.
 *
 * A canvas that fails validation used to render as nothing at all: the
 * reply would talk about a diagram the reader could not see, and the
 * only person who knew something had gone wrong was the agent — which
 * is how a thread ends up with the same view attempted four times. Say
 * it plainly instead, and put the retry in the reader's hands rather
 * than leaving the agent to guess whether it should try again.
 */
export function CanvasFailed({ title, onRetry, isRetrying = false }: CanvasFailedProps) {
  return (
    <ChatCard
      icon={ImageOff}
      title={`${title || 'A generated view'} couldn’t be drawn`}
      description="Your teammate knows what went wrong and can try again."
      footer={
        onRetry && (
          <ChatCardAction leftIcon={<RefreshCw size={12} />} onClick={onRetry} isLoading={isRetrying}>
            Try again
          </ChatCardAction>
        )
      }
    />
  )
}
