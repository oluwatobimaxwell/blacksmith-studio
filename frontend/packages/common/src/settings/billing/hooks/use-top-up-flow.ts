import { useNavigate } from 'react-router-dom'
import type { CreditConfig } from '@blacksmith/api'
import { topUpSaving } from '../utils/top-up-saving'
import type { Audience } from './use-credit-actions'
import { useCheckoutProvider } from './use-checkout-provider'
import { useDisplayCurrency } from './use-display-currency'
import { usePlanAdvantage } from './use-plan-advantage'
import { useTeamTopUp } from './use-team-top-up'
import { useTopUp } from './use-top-up'

interface UseTopUpFlowArgs {
  isOpen: boolean
  config: CreditConfig | null
  monthlyBudget: number
  currentBalance: number
  lowBalanceThreshold: number
  orgId?: string
  plansPath?: string
  audience: Audience
  onConfirm: (credits: number, provider?: string) => void
}

/** Everything the top-up screen shows, worked out in one place so the
 *  screen itself only lays it out. */
export function useTopUpFlow({
  isOpen,
  config,
  monthlyBudget,
  currentBalance,
  lowBalanceThreshold,
  orgId,
  plansPath,
  audience,
  onConfirm,
}: UseTopUpFlowArgs) {
  // Both sides stay live, so switching back restores the selection.
  const personal = useTopUp({ config, isOpen, monthlyBudget })
  const team = useTeamTopUp({ config, isOpen })
  const active = audience === 'team' ? team : personal

  const provider = useCheckoutProvider({
    providers: config?.providers,
    credits: active.credits,
    onCheckout: (slug) => onConfirm(active.credits, slug),
  })
  const money = useDisplayCurrency({
    enabled: isOpen,
    charge: provider.selected ?? undefined,
  })

  const navigate = useNavigate()
  const advantage = usePlanAdvantage(active.credits, isOpen, orgId)
  const saving = topUpSaving(active.credits, config)

  return {
    personal,
    team,
    active,
    provider,
    money,
    price: money.format(active.totalCents),
    chargeNote: money.note(active.totalCents),
    saving: saving
      ? {
          standardPrice: money.format(saving.standardCents),
          savedPrice: money.format(saving.savedCents),
          percent: saving.percent,
          planName: saving.planName,
        }
      : undefined,
    // Only offered when there is somewhere to send the reader.
    plan:
      advantage && plansPath
        ? {
            advantage,
            price: money.format(advantage.priceCents),
            seePlans: () => navigate(plansPath),
          }
        : null,
    // Their own alert level, not a number we invented to hurry them.
    isLowBalance: lowBalanceThreshold > 0 && currentBalance <= lowBalanceThreshold,
  }
}
