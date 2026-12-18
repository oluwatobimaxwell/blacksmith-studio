import { describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { render } from '@blacksmith/test-utils'
import { ActionMenu } from '../menu/action-menu'
import { Popover, PopoverContent, PopoverTrigger } from './popover'

describe('PopoverContent', () => {
  it('should stay open while a menu inside it is opened and picked from', async () => {
    const onPick = vi.fn()
    render(
      <Popover isLazy>
        <PopoverTrigger>
          <button type="button">Open</button>
        </PopoverTrigger>
        <PopoverContent>
          <ActionMenu trigger={<button>Whose</button>} items={[{ label: 'Anyone', onClick: onPick }]} />
        </PopoverContent>
      </Popover>,
    )

    await userEvent.click(screen.getByRole('button', { name: 'Open' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Whose' }))
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Anyone' }))

    expect(onPick).toHaveBeenCalledOnce()
    expect(screen.getByRole('button', { name: 'Whose' })).toBeVisible()
  })

  it('should draw in a portal outside a pane that clips it, when asked to', async () => {
    render(
      <div data-testid="pane" style={{ overflow: 'hidden' }}>
        <Popover isLazy>
          <PopoverTrigger>
            <button type="button">Open</button>
          </PopoverTrigger>
          <PopoverContent inPortal>Above everything</PopoverContent>
        </Popover>
      </div>,
    )

    await userEvent.click(screen.getByRole('button', { name: 'Open' }))

    const content = await screen.findByText('Above everything')
    expect(screen.getByTestId('pane')).not.toContainElement(content)
  })
})
