import { createRef } from 'react'
import { describe, expect, it } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { Surface } from './surface'

describe('Surface', () => {
  it('should render its children', () => {
    render(<Surface>Inside</Surface>)
    expect(screen.getByText('Inside')).toBeInTheDocument()
  })

  it('should accept all three tone values without crashing', () => {
    const tones = ['paper', 'subtle', 'accent'] as const
    for (const tone of tones) {
      const { unmount } = render(<Surface tone={tone}>X</Surface>)
      expect(screen.getByText('X')).toBeInTheDocument()
      unmount()
    }
  })

  it('should accept overrides for borderRadius / boxShadow', () => {
    const { container } = render(
      <Surface borderRadius="lg" boxShadow="md">
        x
      </Surface>,
    )
    expect(container.firstChild).toHaveStyle({ borderRadius: 'var(--chakra-radii-lg)' })
  })

  it('should forward a ref to the underlying div', () => {
    const ref = createRef<HTMLDivElement>()
    render(<Surface ref={ref}>x</Surface>)
    expect(ref.current).toBeInstanceOf(HTMLDivElement)
  })

  it('should match snapshot', () => {
    const { container } = render(<Surface>Snap</Surface>)
    expect(container.firstChild).toMatchSnapshot()
  })
})
