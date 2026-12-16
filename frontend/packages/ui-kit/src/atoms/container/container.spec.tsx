import { describe, expect, it } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { Container } from './container'

describe('Container', () => {
  it('should render its children', () => {
    render(<Container>Hello</Container>)
    expect(screen.getByText('Hello')).toBeInTheDocument()
  })

  it('should accept a size prop', () => {
    const { container } = render(<Container size="narrow">x</Container>)
    expect(container.firstChild).toBeInTheDocument()
  })

  it('should default to default size when none is passed', () => {
    const { container } = render(<Container>x</Container>)
    expect(container.firstChild).toBeInTheDocument()
  })

  it('should accept custom maxW override', () => {
    const { container } = render(<Container maxW="500px">x</Container>)
    expect(container.firstChild).toHaveStyle({ maxWidth: '500px' })
  })

  it('should match snapshot', () => {
    const { container } = render(<Container>Snap</Container>)
    expect(container.firstChild).toMatchSnapshot()
  })
})
