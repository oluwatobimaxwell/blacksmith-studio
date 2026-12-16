import { useBillingConfig } from '@blacksmith/common/settings/billing'
import { useBillingMode } from '@/api/hooks/billing'
import { AiAccountPage } from './components/ai-account-page'
import { CreditsSection } from './components/credits-section'

/** A workspace's billing in its settings: its credits, or on a self-hosted Studio, which buys nothing from us, what is
 *  left on its own AI account. */
export default function BillingSection() {
  const { orgId } = useBillingConfig()
  const { mode, isLoading } = useBillingMode(orgId)

  if (isLoading) return null
  return mode === 'usage' ? <AiAccountPage /> : <CreditsSection />
}
