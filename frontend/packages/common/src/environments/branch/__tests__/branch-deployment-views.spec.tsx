import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { BranchDeploymentViews } from '../components/branch-deployment-views'
import type { BranchDeploymentView } from '../hooks/use-branch-deployment-view'

vi.mock('../../tabs/deployment/components/deployment-body', () => ({
  DeploymentBody: ({ tab }: { tab: { view: string } }) => <div>body: {tab.view}</div>,
}))

function views(over: Partial<BranchDeploymentView> = {}): BranchDeploymentView {
  return {
    isServed: false,
    buildLog: { isOpen: false, onOpen: vi.fn() },
    body: { view: 'build', setView: vi.fn() },
    ...over,
  } as unknown as BranchDeploymentView
}

describe('BranchDeploymentViews', () => {
  it('should show how a served branch runs, its logs and build log a tab away', () => {
    render(
      <BranchDeploymentViews
        views={views({
          isServed: true,
          body: { view: 'runtime', setView: vi.fn() },
        } as unknown as Partial<BranchDeploymentView>)}
      />,
    )

    expect(screen.getByText('body: runtime')).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: /Logs/ })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: /Build log/ })).toBeInTheDocument()
  })

  it('should keep the build log of a branch not served behind a button until asked for', async () => {
    const shown = views()
    const { user, rerender } = render(<BranchDeploymentViews views={shown} />)

    expect(screen.queryByText(/body:/)).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Show the build log' }))
    expect(shown.buildLog.onOpen).toHaveBeenCalled()

    rerender(
      <BranchDeploymentViews
        views={views({ buildLog: { ...shown.buildLog, isOpen: true } } as unknown as Partial<BranchDeploymentView>)}
      />,
    )
    expect(screen.getByText('body: build')).toBeInTheDocument()
  })
})
