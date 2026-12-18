import { describe, expect, it, vi } from 'vitest'
import { useRef } from 'react'
import { act, screen } from '@testing-library/react'
import { render } from '@blacksmith/test-utils'
import { useQuickActionsRequest, type QuickActionsRequest } from '../hooks/use-quick-actions-request'
import { QuickActionsRequestContext } from '../components/quick-actions-request-context'
import { QuickActionsPanel } from '../components/quick-actions-panel'
import { useQuickActionsMenu } from '../hooks/use-quick-actions-menu'
import { usePlusMenu } from '../hooks/use-plus-menu'
import { skillActions } from '../utils/skill-actions'
import { SKILL_COMMANDS } from '../utils/skill-commands'

let request: QuickActionsRequest
const showChat = vi.fn()
const send = vi.fn()

/** The `+` menu's quick actions, shown when the menu opens on them. */
function Actions() {
  const menu = usePlusMenu()
  const quick = useQuickActionsMenu(null, menu)
  const searchRef = useRef<HTMLInputElement | null>(null)
  if (!menu.isOpen || menu.view !== 'actions') return null
  return (
    <QuickActionsPanel
      actions={skillActions(vi.fn(), SKILL_COMMANDS)}
      searchRef={searchRef}
      initialQuery={quick.initialQuery}
      onPick={vi.fn()}
      onClose={menu.close}
    />
  )
}

function Harness() {
  request = useQuickActionsRequest(showChat, send)
  return (
    <QuickActionsRequestContext.Provider value={request}>
      <Actions />
    </QuickActionsRequestContext.Provider>
  )
}

describe('The quick actions, asked from the overview', () => {
  it('should show the chat, and open narrowed to what the stage asks for', async () => {
    render(<Harness />)

    act(() => request.open('review'))

    expect(showChat).toHaveBeenCalled()

    expect(await screen.findByRole('searchbox', { name: 'Search actions' })).toHaveValue('review')
    expect(screen.getByText('Code review')).toBeInTheDocument()
    expect(screen.queryByText('Build the ticket')).not.toBeInTheDocument()
  })

  it('should show the chat and send a skill straight away when asked to run it', () => {
    render(<Harness />)

    act(() => request.run('/create-pr'))

    expect(showChat).toHaveBeenCalled()
    expect(send).toHaveBeenCalledWith('/create-pr')
  })
})
