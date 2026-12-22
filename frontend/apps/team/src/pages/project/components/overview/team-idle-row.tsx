import { AvatarStack, RecordRow } from '@blacksmith/ui-kit'
import type { TeamAtWorkRow } from '../../utils'

/** The team members with nothing on, folded into one row: their faces, and who they are. */
export function TeamIdleRow({ idle, line }: { idle: TeamAtWorkRow[]; line: string }) {
  return (
    <RecordRow
      isOnPage
      isRoomy
      start={
        <AvatarStack
          items={idle.map((row) => ({
            key: row.id,
            name: row.name,
            src: row.avatarUrl,
            tooltip: `${row.name} · ${row.role}`,
          }))}
          size="xs"
          max={4}
        />
      }
      subtitle={line}
    />
  )
}
