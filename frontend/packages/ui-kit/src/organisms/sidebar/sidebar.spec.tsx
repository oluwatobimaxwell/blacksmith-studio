import { describe, expect, it } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { NavItem } from '../../molecules/nav-item'
import { Sidebar } from './sidebar'

describe('Sidebar', () => {
  it('should render its children inside a nav element', () => {
    const { container } = render(
      <Sidebar>
        <NavItem label="General" tone="canvas" />
        <NavItem label="Members" tone="canvas" />
      </Sidebar>,
    )
    expect(container.querySelector('nav')).toBeInTheDocument()
    expect(screen.getByText('General')).toBeInTheDocument()
    expect(screen.getByText('Members')).toBeInTheDocument()
  })

  it('should render the brand slot when provided', () => {
    render(
      <Sidebar brand={<div data-testid="brand">B</div>}>
        <NavItem label="x" tone="canvas" />
      </Sidebar>,
    )
    expect(screen.getByTestId('brand')).toBeInTheDocument()
  })

  it('should render the footer slot when provided', () => {
    render(
      <Sidebar footer={<div data-testid="foot">F</div>}>
        <NavItem label="x" tone="canvas" />
      </Sidebar>,
    )
    expect(screen.getByTestId('foot')).toBeInTheDocument()
  })

  it('should render as an aside element', () => {
    const { container } = render(
      <Sidebar>
        <NavItem label="x" tone="canvas" />
      </Sidebar>,
    )
    expect(container.querySelector('aside')).toBeInTheDocument()
  })

  it('should match snapshot', () => {
    const { container } = render(
      <Sidebar brand={<div>brand</div>}>
        <NavItem label="One" tone="canvas" />
      </Sidebar>,
    )
    expect(container.firstChild).toMatchSnapshot()
  })
})
