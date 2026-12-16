import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { NavItem } from './nav-item'

describe('NavItem', () => {
  it('should render the label as text content', () => {
    render(<NavItem label="Project" />)
    expect(screen.getByText('Project')).toBeInTheDocument()
  })

  it('should render an anchor when href is provided', () => {
    render(<NavItem label="Sprint" href="/sprint" />)
    expect(screen.getByRole('link', { name: 'Sprint' })).toHaveAttribute('href', '/sprint')
  })

  it('should set aria-current="page" when isActive', () => {
    render(<NavItem label="Active" href="#" isActive />)
    expect(screen.getByRole('link', { name: 'Active' })).toHaveAttribute('aria-current', 'page')
  })

  it('should not set aria-current when not active', () => {
    render(<NavItem label="Idle" href="#" />)
    expect(screen.getByRole('link', { name: 'Idle' })).not.toHaveAttribute('aria-current')
  })

  it('should fire onClick when clicked', async () => {
    const onClick = vi.fn()
    const { user } = render(<NavItem label="X" onClick={onClick} />)
    await user.click(screen.getByText('X'))
    expect(onClick).toHaveBeenCalled()
  })

  it('should match snapshot', () => {
    const { container } = render(<NavItem label="Snap" href="#" isActive />)
    expect(container.firstChild).toMatchSnapshot()
  })
})
