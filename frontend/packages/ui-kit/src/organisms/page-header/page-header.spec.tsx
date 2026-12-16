import { describe, expect, it } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { PageHeader } from './page-header'

describe('PageHeader', () => {
  it('should render the title', () => {
    render(<PageHeader title="Lendkit" />)
    expect(screen.getByRole('heading', { name: 'Lendkit' })).toBeInTheDocument()
  })

  it('should render the eyebrow when provided', () => {
    render(<PageHeader eyebrow="Active project" title="X" />)
    expect(screen.getByText('Active project')).toBeInTheDocument()
  })

  it('should render the description (lede) when provided', () => {
    render(<PageHeader title="X" description="A short lede" />)
    expect(screen.getByText('A short lede')).toBeInTheDocument()
  })

  it('should render the actions slot when provided', () => {
    render(<PageHeader title="X" actions={<button type="button">Open</button>} />)
    expect(screen.getByRole('button', { name: 'Open' })).toBeInTheDocument()
  })

  it('should render the meta items when provided', () => {
    render(<PageHeader title="X" meta={[<span key="o">Owner Tobi</span>, <span key="s">Sprint 03</span>]} />)
    expect(screen.getByText('Owner Tobi')).toBeInTheDocument()
    expect(screen.getByText('Sprint 03')).toBeInTheDocument()
  })

  it('should match snapshot', () => {
    const { container } = render(<PageHeader eyebrow="E" title="Snap" description="d" />)
    expect(container.firstChild).toMatchSnapshot()
  })
})
