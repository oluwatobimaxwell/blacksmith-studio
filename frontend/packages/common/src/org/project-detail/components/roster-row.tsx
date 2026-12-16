import type { ReactNode } from 'react'
import { Avatar, Badge, RecordRow } from '@blacksmith/ui-kit'
import { describeContext, displayName, type RosterEntry } from '../utils'

interface Props {
  entry: RosterEntry
  onOpen?: () => void
  end?: ReactNode
}

/** One developer in the roster: face, focus, and how fresh they are. */
export function RosterRow({ entry, onOpen, end }: Props) {
  const { developer, lastUpdateAt } = entry
  const name = displayName(developer)

  return (
    <RecordRow
      title={name}
      titleAfter={developer.isOwner ? <Badge intent="neutral">Owner</Badge> : null}
      subtitle={describeContext(developer.specialization, lastUpdateAt)}
      start={<Avatar src={developer.avatarUrl || undefined} name={name} size="sm" />}
      end={end}
      onClick={onOpen}
      aria-label={onOpen ? `Open ${name}'s details` : undefined}
    />
  )
}
