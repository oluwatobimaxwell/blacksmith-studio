import { beforeEach, describe, expect, it } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { render } from '@blacksmith/test-utils'
import { TaskLayout } from '../task-layout'

describe('TaskLayout', () => {
  beforeEach(() => localStorage.clear())

  it('should put the details away and bring them back, remembered as left', async () => {
    render(<TaskLayout main={<p>The brief</p>} rail={<p>Its facts</p>} />)

    expect(screen.queryByRole('button', { name: 'Details' })).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Close the details' }))
    expect(localStorage.getItem('task:details-open')).toBe('false')
    await userEvent.click(screen.getByRole('button', { name: 'Details' }))

    expect(screen.queryByRole('button', { name: 'Details' })).not.toBeInTheDocument()
    expect(localStorage.getItem('task:details-open')).toBe('true')
  })

  it('should leave a ticket with no rail as the work alone', () => {
    render(<TaskLayout main={<p>The brief</p>} />)

    expect(screen.queryByRole('button', { name: 'Close the details' })).not.toBeInTheDocument()
  })
})
