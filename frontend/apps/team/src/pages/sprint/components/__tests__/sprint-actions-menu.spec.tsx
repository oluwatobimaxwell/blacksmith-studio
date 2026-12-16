import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { SprintActionsMenu } from '../sprint-actions-menu'

function renderMenu(canEditPlan: boolean, onOpenPlan = vi.fn(), onReadBrief?: () => void) {
  const view = render(
    <SprintActionsMenu
      onOpenPlan={onOpenPlan}
      canEditPlan={canEditPlan}
      onReadBrief={onReadBrief}
      canComplete={false}
      onComplete={vi.fn()}
      canManage={false}
      onArchive={vi.fn()}
      canDelete={false}
      onDelete={vi.fn()}
      onOpenSetAside={vi.fn()}
    />,
  )
  return { ...view, onOpenPlan }
}

describe('SprintActionsMenu', () => {
  it('should open the sprint plan to edit from the menu', async () => {
    const { user, onOpenPlan } = renderMenu(true)

    await user.click(screen.getByRole('button', { name: 'Sprint actions' }))
    await user.click(await screen.findByRole('menuitem', { name: 'Edit sprint' }))

    expect(onOpenPlan).toHaveBeenCalledTimes(1)
  })

  it('should offer only to view the plan to someone who cannot change it', async () => {
    const { user } = renderMenu(false)

    await user.click(screen.getByRole('button', { name: 'Sprint actions' }))

    expect(await screen.findByRole('menuitem', { name: 'View plan' })).toBeInTheDocument()
    expect(screen.queryByRole('menuitem', { name: 'Edit sprint' })).not.toBeInTheDocument()
  })

  it('should open the brief from the menu', async () => {
    const onReadBrief = vi.fn()
    const { user } = renderMenu(false, vi.fn(), onReadBrief)

    await user.click(screen.getByRole('button', { name: 'Sprint actions' }))
    await user.click(await screen.findByRole('menuitem', { name: 'Read brief' }))

    expect(onReadBrief).toHaveBeenCalledTimes(1)
  })

  it('should offer no brief for a sprint without one', async () => {
    const { user } = renderMenu(false)

    await user.click(screen.getByRole('button', { name: 'Sprint actions' }))

    expect(await screen.findByRole('menuitem', { name: 'View plan' })).toBeInTheDocument()
    expect(screen.queryByRole('menuitem', { name: 'Read brief' })).not.toBeInTheDocument()
  })
})
