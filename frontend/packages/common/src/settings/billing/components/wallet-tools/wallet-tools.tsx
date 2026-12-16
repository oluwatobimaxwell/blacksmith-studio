import { Activity, Bell, Receipt, Target } from 'lucide-react'
import pluralize from 'pluralize'
import { Box } from '@chakra-ui/react'
import { useWalletTools } from '../../hooks/use-wallet-tools'
import { CreditAlertModal } from '../../modals/credit-alert-modal'
import { PurchaseHistoryDrawer } from '../../subscription/purchase-history-drawer'
import { UsageDrawer } from '../../usage/usage-drawer'
import { BillingActionRow } from '../billing-action-row'

interface WalletToolsProps {
  orgId: string | undefined
  /** The low-balance alert threshold; 0 when the alert is off. */
  threshold: number
}

/** Everything a credit wallet is asked for, each row saying where it
 *  stands without being opened. The same rows under either billing
 *  mode's card, since both have a wallet. */
export function WalletTools({ orgId, threshold }: WalletToolsProps) {
  const tools = useWalletTools(orgId)

  return (
    <>
      <Box sx={{ '& > * + *': { borderTopWidth: '1px', borderTopStyle: 'solid', borderColor: 'border.subtle' } }}>
        <BillingActionRow
          icon={<Receipt size={15} aria-hidden />}
          label="Purchase history"
          hint="What you have bought, and the receipt for each one."
          value={pluralize('purchase', tools.purchaseCount, true)}
          isUnset={tools.purchaseCount === 0}
          ariaLabel="View purchase history"
          onClick={tools.history.onOpen}
        />
        <BillingActionRow
          icon={<Activity size={15} aria-hidden />}
          label="Usage history"
          hint="Every AI call, what it cost, and what it was for."
          ariaLabel="View usage history"
          onClick={tools.usage.onOpen}
        />
        <BillingActionRow
          icon={<Bell size={15} aria-hidden />}
          label="Low-balance alert"
          hint="We email you before the balance runs out."
          value={threshold > 0 ? `Below ${threshold.toLocaleString()}` : 'Off'}
          isUnset={threshold === 0}
          ariaLabel={threshold > 0 ? 'Edit low-balance alert' : 'Set up low-balance alert'}
          onClick={tools.alert.onOpen}
        />
        <BillingActionRow
          icon={<Target size={15} aria-hidden />}
          label="Spending budgets"
          hint="Cap what a member or a project can spend."
          value={tools.budgetCount > 0 ? `${tools.budgetCount} capping spend` : 'None'}
          isUnset={tools.budgetCount === 0}
          ariaLabel={tools.budgetCount > 0 ? 'Manage budgets' : 'Set up budgets'}
          onClick={tools.manageBudgets}
        />
      </Box>

      <PurchaseHistoryDrawer isOpen={tools.history.isOpen} onClose={tools.history.onClose} orgId={orgId} />
      <UsageDrawer isOpen={tools.usage.isOpen} onClose={tools.usage.onClose} orgId={orgId} />
      <CreditAlertModal isOpen={tools.alert.isOpen} onClose={tools.alert.onClose} orgId={orgId} threshold={threshold} />
    </>
  )
}
