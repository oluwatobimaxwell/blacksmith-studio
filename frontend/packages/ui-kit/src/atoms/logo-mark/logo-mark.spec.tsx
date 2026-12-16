import { describe, expect, it } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { LogoMark } from './logo-mark'

describe('LogoMark', () => {
  it('should render an SVG with Blacksmith aria label', () => {
    render(<LogoMark />)
    expect(screen.getByRole('img', { name: 'Blacksmith' })).toBeInTheDocument()
  })

  it('should default to solid variant when none is passed', () => {
    const { container } = render(<LogoMark />)
    // Solid renders without a defs/gradient block
    expect(container.querySelector('defs')).not.toBeInTheDocument()
  })

  it('should render a gradient when variant=gradient', () => {
    const { container } = render(<LogoMark variant="gradient" />)
    expect(container.querySelector('linearGradient')).toBeInTheDocument()
  })

  it('should accept all four sizes', () => {
    const sizes = ['sm', 'md', 'lg', 'xl'] as const
    for (const size of sizes) {
      const { unmount, container } = render(<LogoMark size={size} />)
      expect(container.firstChild).toBeInTheDocument()
      unmount()
    }
  })

  it('should match snapshot', () => {
    const { container } = render(<LogoMark />)
    expect(container.firstChild).toMatchSnapshot()
  })
})
