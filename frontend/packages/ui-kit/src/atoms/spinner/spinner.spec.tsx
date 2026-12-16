import { describe, expect, it } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { Spinner } from './spinner'

describe('Spinner', () => {
  it('should render a default loading announcement', () => {
    render(<Spinner />)
    expect(screen.getByText(/loading/i)).toBeInTheDocument()
  })

  it('should respect a custom label prop', () => {
    render(<Spinner label="Saving sprint..." />)
    expect(screen.getByText('Saving sprint...')).toBeInTheDocument()
  })

  it('should accept a size prop', () => {
    const { container } = render(<Spinner size="lg" />)
    expect(container.firstChild).toBeInTheDocument()
  })

  it('should accept additional Chakra props', () => {
    const { container } = render(<Spinner thickness="3px" speed="0.5s" />)
    expect(container.firstChild).toBeInTheDocument()
  })

  it('should keep its shape beside a longer flex sibling', () => {
    // Flex would otherwise take the width back off it and spin an
    // oval — the bug this guards is visual, so the snapshot's class
    // hash cannot speak to it.
    const { container } = render(<Spinner />)
    const spinner = container.firstChild as HTMLElement

    expect(getComputedStyle(spinner).flexShrink).toBe('0')
  })

  it('should match snapshot', () => {
    const { container } = render(<Spinner />)
    expect(container.firstChild).toMatchSnapshot()
  })
})
