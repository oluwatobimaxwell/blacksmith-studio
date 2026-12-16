import { describe, expect, it } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { AppShell } from './app-shell'

describe('AppShell', () => {
  it('should render the children inside a main element', () => {
    const { container } = render(<AppShell>Page content</AppShell>)
    expect(container.querySelector('main')).toBeInTheDocument()
    expect(screen.getByText('Page content')).toBeInTheDocument()
  })

  it('should render the rail slot when provided', () => {
    render(<AppShell rail={<aside data-testid="rail">Rail</aside>}>Body</AppShell>)
    expect(screen.getByTestId('rail')).toBeInTheDocument()
  })

  it('should render without a rail when none is provided', () => {
    const { container } = render(<AppShell>Body</AppShell>)
    expect(container.querySelector('main')).toBeInTheDocument()
  })

  it('should accept custom contentMaxW', () => {
    render(<AppShell contentMaxW="500px">Body</AppShell>)
    expect(screen.getByText('Body')).toBeInTheDocument()
  })

  it('should match snapshot', () => {
    const { container } = render(<AppShell rail={<aside>R</aside>}>Snap</AppShell>)
    expect(container.firstChild).toMatchSnapshot()
  })
})
