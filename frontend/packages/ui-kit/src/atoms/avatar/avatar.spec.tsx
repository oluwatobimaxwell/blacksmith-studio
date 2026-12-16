import { describe, expect, it } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { Avatar } from './avatar'

describe('Avatar', () => {
  it('should render initials from the name when no image is provided', () => {
    render(<Avatar name="Tobi Sholanke" />)
    expect(screen.getByText('TS')).toBeInTheDocument()
  })

  it('should expose name as aria-label', () => {
    render(<Avatar name="Ada" />)
    expect(screen.getByLabelText('Ada')).toBeInTheDocument()
  })

  it('should accept a size prop', () => {
    const { container } = render(<Avatar name="X" size="lg" />)
    expect(container.firstChild).toBeInTheDocument()
  })

  it('should accept a src prop without crashing', () => {
    const { container } = render(<Avatar name="X" src="https://example.com/avatar.png" />)
    expect(container.firstChild).toBeInTheDocument()
  })

  it('should cover the tile while a photo loads, and not without one', () => {
    const { rerender } = render(<Avatar name="Ada" src="https://example.com/avatar.png" />)
    expect(screen.getByTestId('avatar-loading')).toBeInTheDocument()

    rerender(<Avatar name="Ada" />)
    expect(screen.queryByTestId('avatar-loading')).not.toBeInTheDocument()
  })

  it('should match snapshot', () => {
    const { container } = render(<Avatar name="Snap" />)
    expect(container.firstChild).toMatchSnapshot()
  })
})
