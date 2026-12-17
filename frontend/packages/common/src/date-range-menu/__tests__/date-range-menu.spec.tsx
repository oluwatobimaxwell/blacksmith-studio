import { describe, expect, it } from 'vitest'
import { render, screen, waitFor } from '@blacksmith/test-utils'
import { useDateRange } from '../../hooks/use-date-range'
import type { DateRangeAnchors } from '../../utils/resolve-date-range'
import { DateRangeMenu } from '../date-range-menu'

function Harness({ anchors }: { anchors?: DateRangeAnchors }) {
  const range = useDateRange({
    presets: ['7d', '30d', 'this-sprint', 'all-time', 'custom'],
    anchors,
  })
  return <DateRangeMenu range={range} />
}

describe('DateRangeMenu', () => {
  it('should list the presets whose anchors exist and the custom row', async () => {
    const { user } = render(<Harness anchors={{ sprintStart: '2026-08-24' }} />)
    await user.click(screen.getByRole('button', { name: /last 30 days/i }))
    expect(await screen.findByRole('button', { name: /last 7 days/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /this sprint/i })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /all time/i })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /custom range/i })).toBeInTheDocument()
  })

  it('should switch the trigger to the chosen preset', async () => {
    const { user } = render(<Harness />)
    await user.click(screen.getByRole('button', { name: /last 30 days/i }))
    await user.click(await screen.findByRole('button', { name: /last 7 days/i }))
    await waitFor(() => expect(screen.getAllByRole('button', { name: /last 7 days/i })).toHaveLength(1))
    expect(screen.queryByRole('button', { name: /last 30 days/i })).not.toBeInTheDocument()
  })

  it('should show two date pickers for a custom range', async () => {
    const { user } = render(<Harness />)
    await user.click(screen.getByRole('button', { name: /last 30 days/i }))
    await user.click(await screen.findByRole('button', { name: /custom range/i }))
    expect(await screen.findByText('to')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /custom range/i })).toHaveAttribute('aria-pressed', 'true')
  })
})
