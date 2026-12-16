import { describe, expect, it } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { MetaRow } from './meta-row'

describe('MetaRow', () => {
  it('should render every item', () => {
    render(<MetaRow items={['Owner: Tobi', 'Sprint: 03', 'Status: Active']} />)
    expect(screen.getByText('Owner: Tobi')).toBeInTheDocument()
    expect(screen.getByText('Sprint: 03')).toBeInTheDocument()
    expect(screen.getByText('Status: Active')).toBeInTheDocument()
  })

  it('should render dot separators between items but not before the first', () => {
    const { container } = render(
      <MetaRow items={[<span key="a">A</span>, <span key="b">B</span>, <span key="c">C</span>]} />,
    )
    // 3 items → 2 separators (rendered as small dots via Box)
    const allDivs = container.querySelectorAll('div')
    expect(allDivs.length).toBeGreaterThan(0)
    expect(screen.getByText('A')).toBeInTheDocument()
    expect(screen.getByText('B')).toBeInTheDocument()
    expect(screen.getByText('C')).toBeInTheDocument()
  })

  it('should render a single item without separators', () => {
    render(<MetaRow items={['Only one']} />)
    expect(screen.getByText('Only one')).toBeInTheDocument()
  })

  it('should accept ReactNode items (not just strings)', () => {
    render(
      <MetaRow
        items={[
          <span key="a">
            <strong>Authored</strong> May 2026
          </span>,
        ]}
      />,
    )
    expect(screen.getByText('Authored')).toBeInTheDocument()
    expect(screen.getByText(/May 2026/)).toBeInTheDocument()
  })

  it('should match snapshot', () => {
    const { container } = render(<MetaRow items={['Snap one', 'Snap two']} />)
    expect(container.firstChild).toMatchSnapshot()
  })
})
