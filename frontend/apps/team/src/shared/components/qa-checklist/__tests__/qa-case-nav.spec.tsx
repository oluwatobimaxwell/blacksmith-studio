import { describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { render } from '@blacksmith/test-utils'
import { QaCaseNav } from '../qa-case-nav'
import { qaRecord } from './fixtures'

const record = qaRecord('t2', {
  previous: { id: 't1', title: 'Saves the draft' },
  next: { id: 'r1', title: 'Resume still opens' },
  position: 2,
  total: 3,
})

describe('QaCaseNav', () => {
  it('should step to the cases the record names either side', async () => {
    const onSelectCase = vi.fn()
    render(<QaCaseNav record={record} onSelectCase={onSelectCase} />)

    expect(screen.getByText('2 of 3')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Next' }))
    await userEvent.click(screen.getByRole('button', { name: 'Previous' }))

    expect(onSelectCase.mock.calls).toEqual([['r1'], ['t1']])
  })

  it('should name the next case on hover', async () => {
    render(<QaCaseNav record={record} onSelectCase={vi.fn()} />)

    await userEvent.hover(screen.getByRole('button', { name: 'Next' }))

    expect(await screen.findByText('Resume still opens')).toBeInTheDocument()
  })

  it('should stop at either end of the checklist', () => {
    render(<QaCaseNav record={qaRecord('t1', { next: { id: 't2', title: 'x' }, total: 2 })} onSelectCase={vi.fn()} />)

    expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Next' })).toBeEnabled()
  })
})
