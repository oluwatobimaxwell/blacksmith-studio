import { SettingsCard } from '@blacksmith/ui-kit'
import { BRAND_NAME } from '@/shared/brand'
import { CheckList } from '../../../components/check-list'
import type { UseIntegrationStatusResult } from '../hooks/use-integration-status'

/** Whether the reviewer App can reach the repository, as checks. */
export function IntegrationChecklist({ status }: { status: UseIntegrationStatusResult }) {
  return (
    <SettingsCard
      title="Integration health"
      description={`The App has to be installed on the repo so ${BRAND_NAME} can open pull requests and post reviews.`}
      flush
    >
      <CheckList checks={status.checks} />
    </SettingsCard>
  )
}
