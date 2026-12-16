import { VStack } from '@chakra-ui/react'
import type { StudioDraftRow } from '@blacksmith/api'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/router/use-build-path'
import { SprintSection } from '@blacksmith/common/sprints-screen'
import { DraftRow } from './draft-row'

/** Sprints the team is still planning. Nothing renders when there are none. */
export function DraftsSection({ drafts }: { drafts: StudioDraftRow[] }) {
  const p = useBuildPath()
  if (drafts.length === 0) return null
  return (
    <SprintSection
      eyebrow="Planning"
      title="Drafts"
      description="Sprints still being planned. Nothing in them is on the board yet."
      count={drafts.length}
    >
      <VStack as="ul" align="stretch" spacing={0} listStyleType="none">
        {drafts.map((draft) => (
          <DraftRow key={draft.id} draft={draft} href={p.build(Path.SprintStudio, { sprintId: draft.id })} />
        ))}
      </VStack>
    </SprintSection>
  )
}
