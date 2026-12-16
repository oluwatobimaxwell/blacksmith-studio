import { CreditCard } from 'lucide-react'
import { PageEmpty } from '@blacksmith/common/page-empty'
import { SettingsSectionPage } from '@blacksmith/ui-kit'
import { useBillingData } from '../hooks/use-billing-data'
import { CREDITS_DESCRIPTION } from '../utils/copy'
import { CreditsPage } from './credits-page'

/** A team's billing in its settings: it pays only with credits, so this is its credits. */
export function CreditsSection() {
  const billing = useBillingData()

  if (billing.isLoading) {
    return (
      <SettingsSectionPage title="Credits" description={CREDITS_DESCRIPTION} isLoading>
        {null}
      </SettingsSectionPage>
    )
  }
  if (billing.isError || !billing.credits) {
    return (
      <PageEmpty
        isFramed
        icon={<CreditCard />}
        title="Couldn't load the workspace's credits"
        description="Refresh the page or try again in a moment."
      />
    )
  }
  return <CreditsPage credits={billing.credits} config={billing.config} />
}
