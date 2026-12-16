import type { CreditConfig, CreditsSummary } from '@blacksmith/api'
import { Alert, Flex, SettingsSectionPage } from '@blacksmith/ui-kit'
import { useBillingConfig, useCreditsPage } from '@blacksmith/common/settings/billing'
import { CREDITS_DESCRIPTION } from '../utils/copy'
import { TopUp } from './top-up'

/** A workspace that buys credits: a warning when they run low, the balance, and buying more. */
export function CreditsPage({ credits, config }: { credits: CreditsSummary; config: CreditConfig | null }) {
  const { orgId } = useBillingConfig()
  const page = useCreditsPage(orgId, credits)

  return (
    <SettingsSectionPage title="Credits" description={CREDITS_DESCRIPTION}>
      <Flex direction="column" gap="lg">
        {page.isLow && (
          <Alert intent="warning" title="Credits running low">
            {credits.available.toLocaleString()} credits left, below the alert line of{' '}
            {credits.low_balance_threshold.toLocaleString()}. Buy more so work is not interrupted.
          </Alert>
        )}
        <TopUp credits={credits} config={config} monthlyBudget={page.perMember} creditActions={page.creditActions} />
      </Flex>
    </SettingsSectionPage>
  )
}
