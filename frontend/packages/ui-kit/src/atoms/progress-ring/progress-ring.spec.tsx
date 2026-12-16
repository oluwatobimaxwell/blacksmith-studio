import { describe, expect, it } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { ProgressRing } from './progress-ring'

describe('ProgressRing', () => {
  it('should expose its value as a progressbar', () => {
    render(<ProgressRing value={2} max={3} aria-label="2 of 3 this week" />)
    const ring = screen.getByRole('progressbar', { name: '2 of 3 this week' })
    expect(ring).toHaveAttribute('aria-valuenow', '2')
    expect(ring).toHaveAttribute('aria-valuemax', '3')
  })

  it('should show its label in the middle', () => {
    render(<ProgressRing value={2} max={3} label="2/3" />)
    expect(screen.getByText('2/3')).toBeInTheDocument()
  })
})
