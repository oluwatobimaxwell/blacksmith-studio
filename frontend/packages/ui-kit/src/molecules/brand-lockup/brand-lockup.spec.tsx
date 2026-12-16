import { describe, expect, it } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { StudioMark } from '../../atoms/studio-mark'
import { BrandLockup } from './brand-lockup'
import { BrandProvider } from './brand-context'
import { BrandName } from './brand-name'

describe('BrandLockup', () => {
  it('should render the Blacksmith wordmark', () => {
    render(<BrandLockup />)
    // LogoMark also has aria-label="Blacksmith" via SVG title; expect ≥ 1 match
    expect(screen.getAllByText('Blacksmith').length).toBeGreaterThanOrEqual(1)
  })

  it('should render the LogoMark alongside the wordmark', () => {
    render(<BrandLockup />)
    expect(screen.getByRole('img', { name: 'Blacksmith' })).toBeInTheDocument()
  })

  it('should render a subtitle when provided', () => {
    render(<BrandLockup subtitle="Experience" />)
    expect(screen.getByText('Experience')).toBeInTheDocument()
  })

  it('should caption the wordmark Experience when no brand is provided', () => {
    render(<BrandLockup />)
    expect(screen.getByText('Experience')).toBeInTheDocument()
  })

  it("should caption the wordmark with the provider's product", () => {
    render(
      <BrandProvider product="Team">
        <BrandLockup />
      </BrandProvider>,
    )
    expect(screen.getByText('Team')).toBeInTheDocument()
    expect(screen.queryByText('Experience')).not.toBeInTheDocument()
  })

  it('should prefer an explicit subtitle to the provided product', () => {
    render(
      <BrandProvider product="Team">
        <BrandLockup subtitle="Setup" />
      </BrandProvider>,
    )
    expect(screen.getByText('Setup')).toBeInTheDocument()
    expect(screen.queryByText('Team')).not.toBeInTheDocument()
  })

  it("should draw the provider's logo", () => {
    render(
      <BrandProvider product="Studio" mark={StudioMark}>
        <BrandLockup />
      </BrandProvider>,
    )
    expect(screen.getByRole('img', { name: 'Blacksmith Studio' })).toBeInTheDocument()
  })

  it('should leave the wordmark alone when the subtitle is null', () => {
    render(
      <BrandProvider product="Team">
        <BrandLockup subtitle={null} />
      </BrandProvider>,
    )
    expect(screen.queryByText('Team')).not.toBeInTheDocument()
  })

  it('should accept all four sizes without crashing', () => {
    const sizes = ['sm', 'md', 'lg', 'xl'] as const
    for (const size of sizes) {
      const { unmount } = render(<BrandLockup size={size} />)
      expect(screen.getAllByText('Blacksmith').length).toBeGreaterThanOrEqual(1)
      unmount()
    }
  })

  it('should render onDark variant without crashing', () => {
    render(<BrandLockup onDark subtitle="Dark" />)
    expect(screen.getAllByText('Blacksmith').length).toBeGreaterThanOrEqual(1)
    expect(screen.getByText('Dark')).toBeInTheDocument()
  })

  it('should match snapshot', () => {
    const { container } = render(<BrandLockup subtitle="Snap" />)
    expect(container.firstChild).toMatchSnapshot()
  })
})

describe('BrandName', () => {
  it('should read Blacksmith Experience when no brand is provided', () => {
    render(<BrandName />)
    expect(screen.getByText('Blacksmith Experience')).toBeInTheDocument()
  })

  it("should read the provider's full name", () => {
    render(
      <BrandProvider product="Team">
        <BrandName />
      </BrandProvider>,
    )
    expect(screen.getByText('Blacksmith Team')).toBeInTheDocument()
  })
})
