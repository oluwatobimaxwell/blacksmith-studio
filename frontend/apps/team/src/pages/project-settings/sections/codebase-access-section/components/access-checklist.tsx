import { SettingsCard } from '@blacksmith/ui-kit'
import { CheckList } from '../../../components/check-list'
import type { CodebaseGate } from '../hooks/use-codebase-access-section'

/** What has to hold before agents can read the code, as checks. */
export function AccessChecklist({ gates }: { gates: CodebaseGate[] }) {
  return (
    <SettingsCard title="Access" description="Every check has to pass before agents can read your code." flush>
      <CheckList checks={gates} />
    </SettingsCard>
  )
}
