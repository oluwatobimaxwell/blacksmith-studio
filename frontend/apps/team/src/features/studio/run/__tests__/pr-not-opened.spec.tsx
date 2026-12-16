import { describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import { render } from '@blacksmith/test-utils'
import { QuickActionsRequestContext } from '../../composer/components/quick-actions-request-context'
import type { QuickActionsRequest } from '../../composer/hooks/use-quick-actions-request'
import { PrNotOpened } from '../components/pr-not-opened'
import { CREATE_PR } from '../utils/create-pr'

describe('PrNotOpened', () => {
  it('should send the teammate the skill that opens the pull request', async () => {
    const actions = { run: vi.fn() } as unknown as QuickActionsRequest

    const { user } = render(
      <QuickActionsRequestContext.Provider value={actions}>
        <PrNotOpened />
      </QuickActionsRequestContext.Provider>,
    )
    await user.click(screen.getByRole('button', { name: 'Create pull request' }))

    expect(screen.getByText('No pull request yet')).toBeInTheDocument()
    expect(actions.run).toHaveBeenCalledWith(CREATE_PR)
  })

  it('should only say so where there is no composer to ask', () => {
    render(<PrNotOpened />)

    expect(screen.getByText('No pull request yet')).toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })
})
