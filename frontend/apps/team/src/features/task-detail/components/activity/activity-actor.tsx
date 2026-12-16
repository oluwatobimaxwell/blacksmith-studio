import { Avatar, Text } from '@blacksmith/ui-kit'
import type { Actor } from '@blacksmith/api'

interface ActivityActorProps {
  actor: Actor | null
}

/**
 * The face beside an entry, and the name inside it.
 *
 * One `Avatar` for agents and people alike: an agent's `avatar_url`
 * is its portrait, and a person's falls back to their initials. The
 * agents used to get a black disc with a sparkle in it, which said
 * "some agent" on a page where the whole question is which one.
 *
 * `System` is the third case — the backend collapses an unset actor
 * to null, and an entry nobody triggered still happened.
 */
export function ActivityActorAvatar({ actor }: ActivityActorProps) {
  return (
    <Avatar
      name={actor?.name ?? 'System'}
      src={actor?.avatar_url || undefined}
      size="sm"
      bg="surface.subtle"
      color="ink.subtle"
      flexShrink={0}
    />
  )
}

/** The actor's name, inside the sentence. The face is the row's, so
 *  this is a name and nothing else. */
export function ActivityActorName({ actor }: ActivityActorProps) {
  return (
    <Text as="span" fontSize="13px" color={actor ? 'ink' : 'ink.muted'} fontWeight={actor ? 600 : 500} noOfLines={1}>
      {actor?.name ?? 'System'}
    </Text>
  )
}
