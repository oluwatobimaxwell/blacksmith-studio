import { describe, expect, it, vi } from 'vitest'
import { renderRoute, screen } from '@blacksmith/test-utils'
import { BillingConfigProvider } from '../../../billing-config'
import { WalletTools } from '../wallet-tools'

vi.mock('@blacksmith/common/queries/billing', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useCreditPurchases: () => ({ data: { count: 2 } }),
  useCreditBudgets: () => ({ data: [] }),
}))

function renderTools(threshold: number) {
  return renderRoute(
    [
      {
        path: '/billing',
        element: (
          <BillingConfigProvider
            value={{
              orgId: undefined,
              subscriptionPath: '/billing',
              budgetsPath: '/billing/budgets',
              plansPath: '/billing/plans',
              parentCrumbs: [],
            }}
          >
            <WalletTools orgId={undefined} threshold={threshold} />
          </BillingConfigProvider>
        ),
      },
      { path: '/billing/budgets', element: <p>Budgets page</p> },
    ],
    { initialEntries: ['/billing'] },
  )
}

describe('WalletTools', () => {
  it('should say where each part of the wallet stands', () => {
    renderTools(500)

    expect(screen.getByText('2 purchases')).toBeInTheDocument()
    expect(screen.queryByText('Statement')).not.toBeInTheDocument()
    expect(screen.getByText('Usage history')).toBeInTheDocument()
    expect(screen.getByText('Below 500')).toBeInTheDocument()
    expect(screen.getByText('None')).toBeInTheDocument()
  })

  it('should open the budgets page from its row', async () => {
    const { user } = renderTools(0)

    await user.click(screen.getByRole('button', { name: 'Set up budgets' }))

    expect(await screen.findByText('Budgets page')).toBeInTheDocument()
  })
})
