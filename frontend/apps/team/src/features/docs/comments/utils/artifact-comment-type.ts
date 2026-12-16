import type { ReactNode } from 'react'
import type { ArtifactThread } from '@blacksmith/api'

/** What one artifact type says about comments on it: how to start one; how a suggested change reads on its card where
 *  the artifact cannot show it in place (`describeChange`); putting it into the artifact within the part its thread
 *  is about (`quote`), false when that is no longer there, and none for a type that takes no suggestions; and bringing
 *  a thread chosen in the Comments panel into view (`reveal`), where the artifact does not scroll to it already. */
export interface ArtifactCommentType {
  howToComment: string
  describeChange?: (change: unknown) => ReactNode
  applyChange?: (change: unknown, quote: string) => boolean
  reveal?: (thread: ArtifactThread) => void
}
