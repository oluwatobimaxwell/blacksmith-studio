import type { Actor } from '@blacksmith/api'
import { relativeTime } from '@blacksmith/common/utils/relative-time'
import type { CommentAuthorView } from '@blacksmith/ui-kit'

/** Who wrote a comment, and when, as its card says it. */
export function commentAuthor(actor: Actor | null, at: string): CommentAuthorView {
  const when = relativeTime(at)
  return {
    name: actor?.name || 'Someone',
    avatarUrl: actor?.avatar_url || undefined,
    when: when === 'now' ? 'Now' : when,
  }
}
