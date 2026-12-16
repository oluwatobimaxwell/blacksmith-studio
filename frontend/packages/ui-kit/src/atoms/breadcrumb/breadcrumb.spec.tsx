import { describe, expect, it } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink } from './breadcrumb'

describe('Breadcrumb', () => {
  it('should render all breadcrumb links', () => {
    render(
      <Breadcrumb>
        <BreadcrumbItem>
          <BreadcrumbLink href="#">Projects</BreadcrumbLink>
        </BreadcrumbItem>
        <BreadcrumbItem>
          <BreadcrumbLink href="#">Lendkit</BreadcrumbLink>
        </BreadcrumbItem>
      </Breadcrumb>,
    )
    expect(screen.getByRole('link', { name: 'Projects' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Lendkit' })).toBeInTheDocument()
  })

  it('should mark the current page item with aria-current', () => {
    render(
      <Breadcrumb>
        <BreadcrumbItem>
          <BreadcrumbLink href="#">A</BreadcrumbLink>
        </BreadcrumbItem>
        <BreadcrumbItem isCurrentPage>
          <BreadcrumbLink>B</BreadcrumbLink>
        </BreadcrumbItem>
      </Breadcrumb>,
    )
    expect(screen.getByText('B')).toHaveAttribute('aria-current', 'page')
  })

  it('should render a slash separator by default', () => {
    const { container } = render(
      <Breadcrumb separator="/">
        <BreadcrumbItem>
          <BreadcrumbLink href="#">A</BreadcrumbLink>
        </BreadcrumbItem>
        <BreadcrumbItem>
          <BreadcrumbLink href="#">B</BreadcrumbLink>
        </BreadcrumbItem>
      </Breadcrumb>,
    )
    expect(container.textContent).toContain('/')
  })

  it('should accept a custom separator node', () => {
    const { container } = render(
      <Breadcrumb separator={<span data-testid="sep">›</span>}>
        <BreadcrumbItem>
          <BreadcrumbLink href="#">A</BreadcrumbLink>
        </BreadcrumbItem>
        <BreadcrumbItem>
          <BreadcrumbLink href="#">B</BreadcrumbLink>
        </BreadcrumbItem>
      </Breadcrumb>,
    )
    expect(container.querySelector('[data-testid="sep"]')).toBeInTheDocument()
  })

  it('should keep a crumb on one line rather than breaking its label', () => {
    // A deep trail of written labels used to shrink every crumb until
    // each wrapped onto two lines — five two-line fragments separated
    // by chevrons, which reads as a broken layout rather than a path.
    render(
      <Breadcrumb
        items={[
          { label: 'Home', to: '/' },
          { label: 'Frontend Engineering', to: '/f' },
          { label: 'Closures and stale captures' },
        ]}
      />,
    )
    expect(screen.getByText('Frontend Engineering')).toHaveStyle({
      whiteSpace: 'nowrap',
    })
    expect(screen.getByText('Closures and stale captures')).toHaveStyle({
      whiteSpace: 'nowrap',
    })
  })

  it('should carry the full label on title, since a long one ellipsises', () => {
    render(<Breadcrumb items={[{ label: 'A very long crumb indeed' }]} />)
    expect(screen.getByText('A very long crumb indeed')).toHaveAttribute('title', 'A very long crumb indeed')
  })

  it('should leave a non-text label without a title', () => {
    // `[object Object]` in a tooltip is worse than no tooltip.
    render(<Breadcrumb items={[{ label: <em>Nodey</em> }]} />)
    expect(screen.getByText('Nodey').closest('span')).not.toHaveAttribute('title')
  })

  it('should match snapshot', () => {
    const { container } = render(
      <Breadcrumb>
        <BreadcrumbItem>
          <BreadcrumbLink href="#">Snap</BreadcrumbLink>
        </BreadcrumbItem>
      </Breadcrumb>,
    )
    expect(container.firstChild).toMatchSnapshot()
  })
})
