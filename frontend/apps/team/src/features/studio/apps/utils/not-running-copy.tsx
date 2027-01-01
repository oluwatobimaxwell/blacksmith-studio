import type { ReactNode } from 'react'
import { Text } from '@blacksmith/ui-kit'

interface Input {
  developer: string
  ranIn: 'computer' | 'chat'
  /** Its developer can run it in this chat. */
  canRunHere: boolean
  /** It ran in another of the viewer's own chats. */
  isOwnChat: boolean
}

/** What a dev install's tab says while it is not running: where it can run from, for whoever reads it. */
export function notRunningCopy({ developer, ranIn, canRunHere, isOwnChat }: Input): ReactNode {
  if (canRunHere) return 'Start it in dev in this chat to open it here. It keeps running while the chat works.'
  if (ranIn === 'chat')
    return isOwnChat
      ? 'This app runs in one of your chats, and its agent computer is asleep. It starts again when the chat next works.'
      : `This app runs in one of ${developer}'s chats, and its agent computer is asleep. It starts again when that chat next works.`
  return (
    <>
      This app runs from {developer}'s machine. Run{' '}
      <Text as="span" variant="mono">
        blacksmith-apps dev
      </Text>{' '}
      there to open it.
    </>
  )
}
