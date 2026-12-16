import { describe, expect, it, vi } from 'vitest'
import userEvent from '@testing-library/user-event'
import { render, screen } from '@blacksmith/test-utils'
import { Button } from '@blacksmith/ui-kit'
import { TaskDomainMenu } from '../task-domain-menu'

describe('TaskDomainMenu', () => {
  it('should change the kind of work from the menu', async () => {
    const onChange = vi.fn()
    render(<TaskDomainMenu value="generic" onChange={onChange} />)

    await userEvent.click(screen.getByRole('button', { name: 'General' }))
    await userEvent.click(await screen.findByRole('menuitemradio', { name: 'Frontend' }))

    expect(onChange).toHaveBeenCalledWith('frontend')
  })

  it("should open from a surface's own trigger", async () => {
    render(<TaskDomainMenu value="backend" onChange={vi.fn()} trigger={<Button>Kind: Backend</Button>} />)

    await userEvent.click(screen.getByRole('button', { name: 'Kind: Backend' }))

    expect(await screen.findByRole('menuitemradio', { name: 'Backend' })).toBeChecked()
  })
})
