import { describe, expect, it } from 'vitest'
import { render } from '@blacksmith/test-utils'
import { Skeleton, SkeletonCircle, SkeletonText } from './skeleton'

describe('Skeleton', () => {
  it('should render a placeholder element', () => {
    const { container } = render(<Skeleton h="40px" w="100px" />)
    expect(container.firstChild).toBeInTheDocument()
  })

  it('should accept startColor and endColor overrides', () => {
    const { container } = render(<Skeleton h="40px" startColor="red.100" endColor="red.500" />)
    expect(container.firstChild).toBeInTheDocument()
  })

  it('should render SkeletonCircle as a round placeholder', () => {
    const { container } = render(<SkeletonCircle size="40px" />)
    expect(container.firstChild).toBeInTheDocument()
  })

  it('should render SkeletonText with the requested number of lines', () => {
    const { container } = render(<SkeletonText noOfLines={4} />)
    expect(container.firstChild).toBeInTheDocument()
  })

  it('should match snapshot', () => {
    const { container } = render(<Skeleton h="40px" w="120px" />)
    expect(container.firstChild).toMatchSnapshot()
  })
})
