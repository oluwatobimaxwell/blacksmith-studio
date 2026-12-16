import { describe, expect, it } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import type { TaskLink } from '@blacksmith/api'
import { WaitsOnChip } from '../waits-on-chip'

const OPEN: TaskLink = { id: 'a', code: 'PAY-1', title: 'Checkout page', status: 'in_progress' }
const DONE: TaskLink = { id: 'b', code: 'PAY-2', title: 'Card form', status: 'done' }

describe('the waits-on marker on a card', () => {
  it('should count only what is still to finish', () => {
    render(<WaitsOnChip links={[OPEN, DONE]} />)

    expect(screen.getByText('Waits on 1')).toBeInTheDocument()
  })

  it('should still show the links once everything it waits on is done', () => {
    render(<WaitsOnChip links={[DONE]} />)

    expect(screen.getByText('Waits on 1')).toBeInTheDocument()
  })

  it('should show nothing for a task that waits on nothing', () => {
    render(<WaitsOnChip links={[]} />)

    expect(screen.queryByText(/Waits on/)).not.toBeInTheDocument()
  })
})
