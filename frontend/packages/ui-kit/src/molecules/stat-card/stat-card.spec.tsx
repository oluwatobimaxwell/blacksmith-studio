import { describe, expect, it } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { StatCard } from './stat-card'

describe('StatCard', () => {
  it('should render the value and label', () => {
    render(<StatCard value="8" label="PRs merged" />)
    expect(screen.getByText('8')).toBeInTheDocument()
    expect(screen.getByText('PRs merged')).toBeInTheDocument()
  })

  it('should accept ReactNode value (not just numbers)', () => {
    render(<StatCard value="L2" label="Level" />)
    expect(screen.getByText('L2')).toBeInTheDocument()
  })

  it('should accept all five tone values', () => {
    const tones = ['default', 'accent', 'success', 'warning', 'danger'] as const
    for (const tone of tones) {
      const { unmount } = render(<StatCard value="1" label={tone} tone={tone} />)
      expect(screen.getByText(tone)).toBeInTheDocument()
      unmount()
    }
  })

  it('should default to default tone when not specified', () => {
    render(<StatCard value="1" label="Default" />)
    expect(screen.getByText('Default')).toBeInTheDocument()
  })

  it('should match snapshot', () => {
    const { container } = render(<StatCard value="42" label="Snap" tone="accent" />)
    expect(container.firstChild).toMatchSnapshot()
  })
})
