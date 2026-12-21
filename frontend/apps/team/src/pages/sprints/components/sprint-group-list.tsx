import { RecordList } from '@blacksmith/ui-kit'
import { FoldingGroup } from '@blacksmith/common/folding-group'
import type { SprintGroup } from '../utils'
import { SprintRow } from './sprint-row'

/** One stage of the project's sprints: its name and how many, folding the rows under it. */
export function SprintGroupList({ group }: { group: SprintGroup }) {
  return (
    <FoldingGroup label={group.label} count={group.rows.length} defaultIsOpen={!group.isFolded} isOnPage>
      <RecordList
        items={group.rows}
        getItemKey={(row) => row.id}
        renderItem={(row) => <SprintRow row={row} />}
        isOnPage
      />
    </FoldingGroup>
  )
}
