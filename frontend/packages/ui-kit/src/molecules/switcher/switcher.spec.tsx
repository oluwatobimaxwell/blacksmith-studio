import { describe, expect, it, vi } from 'vitest'
import userEvent from '@testing-library/user-event'
import { render, screen, waitFor } from '@blacksmith/test-utils'
import { Switcher, type SwitcherItem } from './switcher'

const ITEMS: SwitcherItem[] = [
  { id: 'a', label: 'Startup senior' },
  { id: 'b', label: 'Enterprise senior' },
  { id: 'c', label: 'Agency senior' },
]

function renderSwitcher(onSelect = vi.fn(), items = ITEMS) {
  render(
    <Switcher
      current={{ id: '', label: 'Pick one' }}
      items={items}
      onSelect={onSelect}
      isSearchable={false}
      matchWidth
    />,
  )
  return onSelect
}

describe('Switcher', () => {
  it('should close on Escape pressed on the trigger', async () => {
    const user = userEvent.setup()
    renderSwitcher()

    const trigger = screen.getByRole('button', { name: /pick one/i })
    await user.click(trigger)
    expect(trigger).toHaveAttribute('aria-expanded', 'true')

    trigger.focus()
    await user.keyboard('{Escape}')

    await waitFor(() => expect(trigger).toHaveAttribute('aria-expanded', 'false'))
  })

  it('should pick a row with the arrow keys and Enter', async () => {
    const user = userEvent.setup()
    const onSelect = renderSwitcher()

    await user.click(screen.getByRole('button', { name: /pick one/i }))
    await screen.findByText('Agency senior')
    await user.keyboard('{ArrowDown}{ArrowDown}{Enter}')

    expect(onSelect).toHaveBeenCalledWith(ITEMS[1])
  })

  it('should show a disabled row with why, and never pick it by click or keyboard', async () => {
    const user = userEvent.setup()
    const items = [ITEMS[0]!, { ...ITEMS[1]!, isDisabled: true, description: 'Already taken.' }, ITEMS[2]!]
    const onSelect = renderSwitcher(vi.fn(), items)

    await user.click(screen.getByRole('button', { name: /pick one/i }))
    await user.click(await screen.findByText('Enterprise senior'))
    expect(screen.getByText('Already taken.')).toBeInTheDocument()
    expect(onSelect).not.toHaveBeenCalled()
    await user.keyboard('{ArrowDown}{ArrowDown}{Enter}')

    expect(onSelect).toHaveBeenCalledWith(items[2])
  })

  it('should open from the trigger with the down arrow', async () => {
    const user = userEvent.setup()
    renderSwitcher()

    screen.getByRole('button', { name: /pick one/i }).focus()
    await user.keyboard('{ArrowDown}')

    expect(await screen.findByText('Startup senior')).toBeVisible()
  })
})
