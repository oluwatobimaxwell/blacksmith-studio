import { describe, expect, it } from 'vitest'
import { render } from '@blacksmith/test-utils'
import { Divider } from './divider'

describe('Divider', () => {
  it('should render an hr element by default', () => {
    const { container } = render(<Divider />)
    expect(container.querySelector('hr')).toBeInTheDocument()
  })

  it('should actually draw a line', () => {
    const { container } = render(<Divider />)
    const rule = container.querySelector('hr') as HTMLElement

    expect(getComputedStyle(rule).borderBottomStyle).toBe('solid')
  })

  it('should draw a line in the subtle variant too', () => {
    // The one that shipped broken. `subtle` is invented here and has
    // no Chakra variant to inherit `borderStyle` from, so it computed
    // to `border-style: none` at all seventeen of its render sites.
    // Every test above passed throughout: an `<hr>` that draws nothing
    // is still an `<hr>`, which is the whole reason this one reads the
    // computed style instead.
    const { container } = render(<Divider variant="subtle" />)
    const rule = container.querySelector('hr') as HTMLElement

    expect(getComputedStyle(rule).borderBottomStyle).toBe('solid')
  })

  it('should draw down its edge when vertical', () => {
    const { container } = render(<Divider orientation="vertical" />)
    const rule = container.querySelector('hr') as HTMLElement

    expect(getComputedStyle(rule).borderLeftStyle).toBe('solid')
  })

  it('should accept orientation="vertical"', () => {
    const { container } = render(<Divider orientation="vertical" />)
    expect(container.firstChild).toBeInTheDocument()
  })

  it('should match snapshot', () => {
    const { container } = render(<Divider />)
    expect(container.firstChild).toMatchSnapshot()
  })
})
