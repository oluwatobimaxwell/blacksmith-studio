import { createContext, useContext, type ReactNode } from 'react'
import type { BreadcrumbItemData } from '@blacksmith/ui-kit'

/**
 * Two billing surfaces share the same building blocks (Subscription
 * overview, Invoices, full-screen Plans page): the personal-account
 * settings at `/settings/billing/*` and the org-management surface
 * at `/:workspaceId/org/settings/billing/*`. Every difference — which
 * org's data to load, where the Stripe redirect returns to, how
 * breadcrumbs read — lives here so the sections stay dumb.
 */
export interface BillingConfigValue {
  /** Subject org for every billing query on this surface. */
  orgId: string | undefined
  /** Landing page for the Billing section (the Subscription
   *  overview). Used for the "back to" close on Plans, for
   *  Stripe's success/cancel redirect, and as the deep-link target
   *  of the Billing crumb. */
  subscriptionPath: string
  /** Credit budgets sub-section. */
  budgetsPath: string
  /** Full-screen Plans focus route. Left out where the workspace pays
   *  only with credits and has no plans: nothing then offers one. */
  plansPath?: string
  /** Crumbs to prepend before the billing crumbs — `[Dashboard,
   *  Settings]` on personal, `[Org name]` on the org surface. */
  parentCrumbs: BreadcrumbItemData[]
}

const BillingConfigContext = createContext<BillingConfigValue | null>(null)

export function BillingConfigProvider({ value, children }: { value: BillingConfigValue; children: ReactNode }) {
  return <BillingConfigContext.Provider value={value}>{children}</BillingConfigContext.Provider>
}

export function useBillingConfig(): BillingConfigValue {
  const ctx = useContext(BillingConfigContext)
  if (!ctx) {
    throw new Error('useBillingConfig must be used inside a BillingConfigProvider.')
  }
  return ctx
}
