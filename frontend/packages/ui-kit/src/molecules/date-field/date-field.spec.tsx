import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { DateField } from './date-field'

describe('DateField', () => {
  it('should read the date it holds, and the placeholder while it holds none', () => {
    const { rerender } = render(<DateField label="Closing date" value="2026-10-24" onChange={vi.fn()} />)
    expect(screen.getByRole('button', { name: /Closing date, 24 Oct 2026/ })).toBeInTheDocument()

    rerender(<DateField label="Closing date" value="" onChange={vi.fn()} placeholder="Stays open" />)
    expect(screen.getByRole('button', { name: /Closing date, Stays open/ })).toBeInTheDocument()
  })

  it('should pick a day from the calendar and hand it on as an ISO date', async () => {
    const onChange = vi.fn()
    const { user } = render(<DateField label="Closing date" value="2026-10-24" onChange={onChange} />)

    await user.click(screen.getByRole('button', { name: /Closing date/ }))
    await user.click(await screen.findByRole('button', { name: new Date(2026, 9, 28).toDateString(), hidden: true }))

    expect(onChange).toHaveBeenCalledWith('2026-10-28')
  })

  it('should clear to empty, but offer no clearing once the field is required', async () => {
    const onChange = vi.fn()
    const { user, rerender } = render(<DateField label="Closing date" value="2026-10-24" onChange={onChange} />)

    await user.click(screen.getByRole('button', { name: /Closing date/ }))
    await user.click(await screen.findByRole('button', { name: 'Clear', hidden: true }))
    expect(onChange).toHaveBeenCalledWith('')

    rerender(<DateField label="Starts" isRequired value="2026-10-24" onChange={onChange} />)
    await user.click(screen.getByRole('button', { name: /Starts/ }))
    expect(screen.queryByRole('button', { name: 'Clear', hidden: true })).not.toBeInTheDocument()
  })
})
