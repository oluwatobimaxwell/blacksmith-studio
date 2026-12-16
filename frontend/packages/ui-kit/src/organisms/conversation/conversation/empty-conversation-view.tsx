import { MessagesSquare } from 'lucide-react'
import { type ReactNode } from 'react'
import { EmptyState } from '../../../molecules/empty-state'

interface EmptyConversationViewProps {
  /** Custom node that completely replaces the default illustration +
   *  heading + body. */
  custom?: ReactNode
  title: ReactNode
  description: ReactNode
}

/**
 * Default empty state for a fresh thread — illustration above a
 * heading/body pair, encouraging the user to send the first message.
 * Pass `custom` to replace it wholesale (e.g. a feature-specific CTA).
 */
export function EmptyConversationView({ custom, title, description }: EmptyConversationViewProps) {
  if (custom !== undefined) return <>{custom}</>
  return <EmptyState icon={<MessagesSquare />} title={title} description={description} />
}
