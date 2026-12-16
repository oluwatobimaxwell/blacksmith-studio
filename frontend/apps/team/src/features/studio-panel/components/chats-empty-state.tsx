import { MessagesSquare } from 'lucide-react'
import { EmptyState, EmptyStateIcon } from '@blacksmith/ui-kit'

/** What the history shows before the person has any chats on the project. */
export function ChatsEmptyState() {
  return (
    <EmptyState
      icon={
        <EmptyStateIcon size="lg">
          <MessagesSquare />
        </EmptyStateIcon>
      }
      title="No chats yet"
      description="Your chats on this project stay here."
    />
  )
}
