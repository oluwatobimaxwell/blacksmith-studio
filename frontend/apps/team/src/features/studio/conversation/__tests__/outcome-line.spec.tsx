import { beforeEach, describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import { render } from '@blacksmith/test-utils'
import { OutcomeLine } from '../components/outcome-line'
import { run } from '../../__tests__/fixtures'

const billing = vi.hoisted(() => ({ canManageBilling: false }))

vi.mock('@/api/hooks/organizations', () => ({
  useOrgCapabilities: () => billing,
}))
vi.mock('@/shared/hooks/use-quota-failure-hrefs', () => ({
  useQuotaFailureHrefs: () => ({ top_up: '/w/1/billing', edit_budget: '/w/1/billing/budgets' }),
}))
vi.mock('@blacksmith/common/hooks', async (actual) => ({
  ...(await actual<typeof import('@blacksmith/common/hooks')>()),
  useCurrentProject: () => ({ workspaceId: '1' }),
  useDefaultWorkspaceId: () => '1',
}))

const OUT = 'There is not enough credit left to run this.'

describe('OutcomeLine', () => {
  beforeEach(() => {
    billing.canManageBilling = false
  })

  it('should offer to add credits to someone who holds the wallet', () => {
    billing.canManageBilling = true
    render(
      <OutcomeLine run={run('a', { state: 'failed', message: OUT, blocked_action: 'top_up' })} isCarriedOn={false} />,
    )

    expect(screen.getByRole('link', { name: 'Add credits' })).toHaveAttribute('href', '/w/1/billing')
    expect(screen.getByText(OUT)).toBeInTheDocument()
  })

  it('should tell everyone else who to ask', () => {
    render(
      <OutcomeLine run={run('a', { state: 'failed', message: OUT, blocked_action: 'top_up' })} isCarriedOn={false} />,
    )

    expect(screen.queryByRole('link')).not.toBeInTheDocument()
    expect(screen.getByText(`${OUT} Ask an owner, admin, or billing manager to raise it.`)).toBeInTheDocument()
  })

  it('should offer nothing for a failure billing did not cause', () => {
    billing.canManageBilling = true
    render(
      <OutcomeLine
        run={run('a', { state: 'failed', message: 'The run stopped before it finished.' })}
        isCarriedOn={false}
      />,
    )

    expect(screen.queryByRole('link')).not.toBeInTheDocument()
    expect(screen.getByText('The run stopped before it finished.')).toBeInTheDocument()
  })

  it('should say how the turn ended when it left no message of its own', () => {
    render(<OutcomeLine run={run('a', { state: 'failed', message: '' })} isCarriedOn={false} />)

    expect(screen.getByText('This turn did not finish.')).toBeInTheDocument()
  })
})
