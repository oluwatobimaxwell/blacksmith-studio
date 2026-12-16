import { SimpleGrid } from '@chakra-ui/react'
import { RecordFrame } from '@blacksmith/ui-kit'
import { formatRelativeTime } from '@blacksmith/common'
import type { ProjectTeam } from '@blacksmith/api'
import { byPage } from '@/shared/utils'
import { Figure } from './figure'

/** How many people are on the project, and how much they have been writing up. */
export function TeamBlock({ team }: { team: ProjectTeam }) {
  return (
    <RecordFrame>
      <SimpleGrid gap="lg" px="lg" py="lg" sx={byPage({ base: { gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' } })}>
        <Figure value={team.developers} label="people" />
        <Figure value={team.updates} label={`updates · ${team.days}d`} tone={team.updates > 0 ? 'accent' : undefined} />
        <Figure value={formatRelativeTime(team.last_update_at) || 'never'} label="last update" />
      </SimpleGrid>
    </RecordFrame>
  )
}
