import { describe, expect, it } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { NavItem } from '../../molecules/nav-item'
import { NavRail } from './nav-rail'

describe('NavRail', () => {
  it('should render its children inside a nav element', () => {
    const { container } = render(
      <NavRail>
        <NavItem label="Project" />
        <NavItem label="Sprint" />
      </NavRail>,
    )
    expect(container.querySelector('nav')).toBeInTheDocument()
    expect(screen.getByText('Project')).toBeInTheDocument()
    expect(screen.getByText('Sprint')).toBeInTheDocument()
  })

  it('should render the brand slot when provided', () => {
    render(
      <NavRail brand={<div data-testid="brand">Brand</div>}>
        <NavItem label="X" />
      </NavRail>,
    )
    expect(screen.getByTestId('brand')).toBeInTheDocument()
  })

  it('should render the footer slot when provided', () => {
    render(
      <NavRail footer={<div data-testid="footer">Footer</div>}>
        <NavItem label="X" />
      </NavRail>,
    )
    expect(screen.getByTestId('footer')).toBeInTheDocument()
  })

  it('should render as an aside element', () => {
    const { container } = render(
      <NavRail>
        <NavItem label="X" />
      </NavRail>,
    )
    expect(container.querySelector('aside')).toBeInTheDocument()
  })

  it('should match snapshot', () => {
    const { container } = render(
      <NavRail brand={<div>brand</div>} footer={<div>footer</div>}>
        <NavItem label="One" />
        <NavItem label="Two" />
      </NavRail>,
    )
    expect(container.firstChild).toMatchSnapshot()
  })
})
