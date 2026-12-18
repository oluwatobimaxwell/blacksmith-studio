import { DescriptionList } from '@blacksmith/ui-kit'
import type { AppInfoRow } from '../../utils'
import { AppDetailSection } from './app-detail-section'
import { AppInfoValue } from './app-info-value'

/** The app's facts, how it stands here, and its maker's links, one a line. */
export function AppInformation({ rows }: { rows: readonly AppInfoRow[] }) {
  return (
    <AppDetailSection title="Information">
      <DescriptionList
        items={rows.map((row) => ({ label: row.label, value: <AppInfoValue row={row} /> }))}
        size="sm"
        labelWidth="140px"
        pt="xs"
      />
    </AppDetailSection>
  )
}
