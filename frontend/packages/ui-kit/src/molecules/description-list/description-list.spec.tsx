import { describe, expect, it } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { DescriptionList } from './description-list'

const ITEMS = [
  { label: 'Owner', value: 'Tobi' },
  { label: 'Sprint', value: '03' },
  { label: 'Status', value: 'Active' },
]

describe('DescriptionList', () => {
  it('should render every label and value', () => {
    render(<DescriptionList items={ITEMS} />)
    for (const item of ITEMS) {
      expect(screen.getByText(String(item.label))).toBeInTheDocument()
      expect(screen.getByText(String(item.value))).toBeInTheDocument()
    }
  })

  it('should render with horizontal direction by default', () => {
    const { container } = render(<DescriptionList items={ITEMS} />)
    expect(container.querySelector('dl')).toBeInTheDocument()
    expect(container.querySelectorAll('dt')).toHaveLength(ITEMS.length)
    expect(container.querySelectorAll('dd')).toHaveLength(ITEMS.length)
  })

  it('should render dividers when divider prop is set (horizontal only)', () => {
    const { container } = render(<DescriptionList items={ITEMS} divider direction="horizontal" />)
    // Divider count = items - 1
    expect(container.querySelectorAll('hr')).toHaveLength(ITEMS.length - 1)
  })

  it('should render with vertical direction', () => {
    const { container } = render(<DescriptionList items={ITEMS} direction="vertical" />)
    expect(container.querySelectorAll('dt')).toHaveLength(ITEMS.length)
    expect(container.querySelectorAll('dd')).toHaveLength(ITEMS.length)
  })

  it('should match snapshot', () => {
    const { container } = render(<DescriptionList items={ITEMS} />)
    expect(container.firstChild).toMatchSnapshot()
  })
})
