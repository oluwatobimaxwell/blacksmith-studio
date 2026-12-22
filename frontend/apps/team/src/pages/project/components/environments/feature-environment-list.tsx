import { RecordList } from '@blacksmith/ui-kit'
import { FoldingGroup, FoldingGroupEmpty } from '@blacksmith/common/folding-group'
import type { FeatureEnvironmentRow as Row } from '../../utils'
import { FeatureEnvironmentRow } from './feature-environment-row'

/** The branches each deployed to an environment of their own, the newest first, under a folding heading. */
export function FeatureEnvironmentList({ rows }: { rows: Row[] }) {
  return (
    <FoldingGroup label="Feature environments" count={rows.length || undefined} isOnPage>
      {rows.length === 0 ? (
        <FoldingGroupEmpty>No branch is deployed to an environment of its own.</FoldingGroupEmpty>
      ) : (
        <RecordList
          items={rows}
          getItemKey={(row) => row.id}
          renderItem={(row) => <FeatureEnvironmentRow row={row} />}
          isOnPage
        />
      )}
    </FoldingGroup>
  )
}
