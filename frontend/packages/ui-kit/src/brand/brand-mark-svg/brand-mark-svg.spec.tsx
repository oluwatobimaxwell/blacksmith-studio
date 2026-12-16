import { describe, expect, it } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { BrandMarkSvg } from './brand-mark-svg'

describe('BrandMarkSvg', () => {
  it('should render an img with Blacksmith alt text', () => {
    render(<BrandMarkSvg />)
    expect(screen.getByAltText('Blacksmith')).toBeInTheDocument()
  })

  it('should accept all four mark variants', () => {
    const variants = ['light', 'dark', 'solid', 'mono'] as const
    for (const variant of variants) {
      const { unmount } = render(<BrandMarkSvg variant={variant} />)
      expect(screen.getByAltText('Blacksmith')).toBeInTheDocument()
      unmount()
    }
  })

  it('should accept all four sizes', () => {
    const sizes = ['sm', 'md', 'lg', 'xl'] as const
    for (const size of sizes) {
      const { unmount } = render(<BrandMarkSvg size={size} />)
      expect(screen.getByAltText('Blacksmith')).toBeInTheDocument()
      unmount()
    }
  })

  it('should resolve a different src per variant', () => {
    const { unmount } = render(<BrandMarkSvg variant="solid" />)
    const solidSrc = (screen.getByAltText('Blacksmith') as HTMLImageElement).src
    unmount()
    render(<BrandMarkSvg variant="mono" />)
    const monoSrc = (screen.getByAltText('Blacksmith') as HTMLImageElement).src
    expect(solidSrc).not.toBe(monoSrc)
  })

  it('should match snapshot', () => {
    const { container } = render(<BrandMarkSvg />)
    expect(container.firstChild).toMatchSnapshot()
  })
})
