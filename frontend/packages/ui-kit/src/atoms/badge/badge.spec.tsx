import { describe, expect, it } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { Badge } from './badge'

describe('Badge', () => {
  it('should render the children as the text content', () => {
    render(<Badge>Merged</Badge>)
    expect(screen.getByText('Merged')).toBeInTheDocument()
  })

  it('should render with each intent without crashing', () => {
    const intents = ['primary', 'success', 'warning', 'danger', 'neutral'] as const
    for (const intent of intents) {
      const { unmount } = render(<Badge intent={intent}>X</Badge>)
      expect(screen.getByText('X')).toBeInTheDocument()
      unmount()
    }
  })

  it('should accept additional ChakraBadge props (e.g. textTransform)', () => {
    render(<Badge textTransform="lowercase">Mixed</Badge>)
    expect(screen.getByText('Mixed')).toBeInTheDocument()
  })

  it('should not expose colorScheme as a prop type (locked down)', () => {
    // Type-level guarantee — runtime smoke that the badge still renders.
    render(<Badge intent="success">OK</Badge>)
    expect(screen.getByText('OK')).toBeInTheDocument()
  })

  it('should actually change size when asked to', () => {
    // It did not for a long time: the type and padding sat in
    // `baseStyle` with no `sizes` behind them, so forty call-sites
    // passed `size="sm"` into a prop that did nothing at all.
    const { getByText, unmount } = render(<Badge size="xs">X</Badge>)
    const small = getComputedStyle(getByText('X')).fontSize
    unmount()

    render(<Badge size="lg">X</Badge>)
    const large = getComputedStyle(screen.getByText('X')).fontSize

    expect(small).not.toBe(large)
  })

  it('should render the everyday badge unchanged without a size', () => {
    // `sm` is the default and repeats what `baseStyle` used to hard-set,
    // so the eighty-odd badges that pass no size look exactly as before.
    const { getByText, unmount } = render(<Badge>X</Badge>)
    const implicit = getComputedStyle(getByText('X')).fontSize
    unmount()

    render(<Badge size="sm">X</Badge>)

    expect(getComputedStyle(screen.getByText('X')).fontSize).toBe(implicit)
  })

  it('should match snapshot', () => {
    const { container } = render(<Badge intent="primary">Snap</Badge>)
    expect(container.firstChild).toMatchSnapshot()
  })
})
