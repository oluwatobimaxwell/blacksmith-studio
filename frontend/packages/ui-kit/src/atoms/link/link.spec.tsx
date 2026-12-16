import { describe, expect, it } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { Link } from './link'

describe('Link', () => {
  it('should render an anchor with the given href', () => {
    render(<Link href="/sprint">Open sprint</Link>)
    const link = screen.getByRole('link', { name: 'Open sprint' })
    expect(link).toHaveAttribute('href', '/sprint')
  })

  it('should render the children as the visible label', () => {
    render(<Link href="#">Hello</Link>)
    expect(screen.getByText('Hello')).toBeInTheDocument()
  })

  it('should accept isExternal prop and add target=_blank', () => {
    render(
      <Link href="https://example.com" isExternal>
        External
      </Link>,
    )
    expect(screen.getByRole('link', { name: 'External' })).toHaveAttribute('target', '_blank')
  })

  it('should accept additional Chakra props', () => {
    render(
      <Link href="#" textDecoration="underline">
        Underlined
      </Link>,
    )
    expect(screen.getByRole('link', { name: 'Underlined' })).toBeInTheDocument()
  })

  it('should match snapshot', () => {
    const { container } = render(<Link href="#">Snap</Link>)
    expect(container.firstChild).toMatchSnapshot()
  })
})
