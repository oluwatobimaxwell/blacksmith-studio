import { describe, expect, it } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { Progress } from './progress'

describe('Progress', () => {
  it('should render with role progressbar', () => {
    render(<Progress value={50} />)
    expect(screen.getByRole('progressbar')).toBeInTheDocument()
  })

  it('should reflect the value via aria-valuenow', () => {
    render(<Progress value={75} />)
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '75')
  })

  it('should respect custom min and max', () => {
    render(<Progress value={5} min={0} max={10} />)
    const bar = screen.getByRole('progressbar')
    expect(bar).toHaveAttribute('aria-valuemin', '0')
    expect(bar).toHaveAttribute('aria-valuemax', '10')
  })

  it('should render an indeterminate progressbar', () => {
    render(<Progress isIndeterminate />)
    expect(screen.getByRole('progressbar')).toBeInTheDocument()
  })

  it('should accept a size prop', () => {
    render(<Progress value={30} size="lg" />)
    expect(screen.getByRole('progressbar')).toBeInTheDocument()
  })

  it('should match snapshot', () => {
    const { container } = render(<Progress value={50} />)
    expect(container.firstChild).toMatchSnapshot()
  })
})
