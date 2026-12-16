import { describe, expect, it } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { BrandLockupSvg } from './brand-lockup-svg'

describe('BrandLockupSvg', () => {
  it('should render an img with Blacksmith alt text', () => {
    render(<BrandLockupSvg />)
    expect(screen.getByAltText('Blacksmith')).toBeInTheDocument()
  })

  it('should accept light and dark variants', () => {
    const { unmount } = render(<BrandLockupSvg variant="light" />)
    expect(screen.getByAltText('Blacksmith')).toBeInTheDocument()
    unmount()
    render(<BrandLockupSvg variant="dark" />)
    expect(screen.getByAltText('Blacksmith')).toBeInTheDocument()
  })

  it('should accept all four sizes', () => {
    const sizes = ['sm', 'md', 'lg', 'xl'] as const
    for (const size of sizes) {
      const { unmount } = render(<BrandLockupSvg size={size} />)
      expect(screen.getByAltText('Blacksmith')).toBeInTheDocument()
      unmount()
    }
  })

  it('should default to a non-empty src', () => {
    render(<BrandLockupSvg />)
    const img = screen.getByAltText('Blacksmith') as HTMLImageElement
    expect(img.src.length).toBeGreaterThan(0)
  })

  it('should match snapshot', () => {
    const { container } = render(<BrandLockupSvg />)
    expect(container.firstChild).toMatchSnapshot()
  })
})
