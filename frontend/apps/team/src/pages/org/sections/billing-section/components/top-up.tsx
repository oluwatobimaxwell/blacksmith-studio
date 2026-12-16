import type { CreditConfig, CreditsSummary } from '@blacksmith/api'
import { prepaidBalanceNote } from '@blacksmith/common/billing'
import { TopUpFlow, WalletTools, useBillingConfig, type useCreditsPage } from '@blacksmith/common/settings/billing'
import { TopUpCard } from './top-up-card'

interface Props {
  credits: CreditsSummary
  config: CreditConfig | null
  /** The budget a top-up is sized for. */
  monthlyBudget: number
  creditActions: ReturnType<typeof useCreditsPage>['creditActions']
}

/** The balance of credits bought, with the wallet's tools, and the flow that buys more. A team has no plan, so the
 *  flow offers none. */
export function TopUp({ credits, config, monthlyBudget, creditActions }: Props) {
  const { orgId } = useBillingConfig()
  return (
    <>
      <TopUpCard
        title="Balance"
        balance={credits.purchased_balance}
        note={prepaidBalanceNote(credits.purchased_balance)}
        actionLabel="Add credits"
        onAction={creditActions.open}
        isActing={creditActions.isCheckingOut}
      >
        <WalletTools orgId={orgId} threshold={credits.low_balance_threshold} />
      </TopUpCard>
      <TopUpFlow
        isOpen={creditActions.isOpen}
        audience={creditActions.audience}
        onAudience={creditActions.setAudience}
        isCheckingOut={creditActions.isCheckingOut}
        config={config}
        currentBalance={credits.purchased_balance}
        lowBalanceThreshold={credits.low_balance_threshold}
        monthlyBudget={monthlyBudget}
        orgId={orgId}
        onClose={creditActions.close}
        onConfirm={creditActions.confirm}
      />
    </>
  )
}
