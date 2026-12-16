import { describe, expect, it } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { StudioMark } from './studio-mark'

describe('StudioMark', () => {
  it('should name Blacksmith Studio to assistive tech', () => {
    render(<StudioMark />)
    expect(screen.getByRole('img', { name: 'Blacksmith Studio' })).toBeInTheDocument()
  })

  it('should sit on its tile', () => {
    const { container } = render(<StudioMark />)
    expect(container.querySelectorAll('rect')).toHaveLength(2)
  })

  it('should draw the prompt alone when mono', () => {
    const { container } = render(<StudioMark variant="mono" />)
    expect(container.querySelectorAll('rect')).toHaveLength(1)
    expect(container.querySelector('linearGradient')).toBeNull()
  })
})
