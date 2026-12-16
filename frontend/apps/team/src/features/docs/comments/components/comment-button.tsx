import { ActionDockToggle } from '@blacksmith/ui-kit'
import { MessageSquarePlus } from 'lucide-react'

interface Props {
  /** What to click once it is pressed, for its tooltip. */
  tooltip: string
  isPressed: boolean
  onToggle: () => void
}

/** The bar button that starts a comment: pressed, the next click on the artifact says where it goes. */
export function CommentButton({ tooltip, isPressed, onToggle }: Props) {
  return (
    <ActionDockToggle
      icon={MessageSquarePlus}
      label="Comment"
      tooltip={tooltip}
      isPressed={isPressed}
      onClick={onToggle}
    />
  )
}
