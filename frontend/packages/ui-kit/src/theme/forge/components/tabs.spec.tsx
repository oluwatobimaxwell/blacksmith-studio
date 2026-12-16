import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { Tab, TabList, Tabs } from '../../../atoms/tabs'
import { SegmentedControl } from '../../../molecules/segmented-control'
import { Classic, declarations, FOCUS_OUTLINE, token } from './test-utils'

const tabs = (variant: 'line' | 'pill') => (
  <Tabs variant={variant}>
    <TabList>
      <Tab>One</Tab>
      <Tab>Two</Tab>
    </TabList>
  </Tabs>
)

const OPTIONS = [
  { value: 'list', label: 'List' },
  { value: 'grid', label: 'Grid' },
]

describe('forge Tabs', () => {
  it('should set pill tabs in a subtle well with an inset hairline and 5px padding', () => {
    render(tabs('pill'))
    expect(declarations(screen.getByRole('tablist'))).toMatchObject({
      background: token('colors', 'surface.subtle'),
      'border-radius': token('radii', 'pill'),
      padding: '5px',
      'box-shadow': 'inset 0 0 0 1px var(--chakra-colors-border-subtle)',
    })
  })

  it('should lift the active pill tab to paper with the hairline and a small drop', () => {
    render(tabs('pill'))
    const selected = declarations(screen.getByRole('tab', { name: 'One' }), '[aria-selected=true]')
    expect(selected.background).toBe(token('colors', 'surface.paper'))
    expect(selected['box-shadow']).toContain('0 1px 2px rgba(0, 0, 0, 0.2)')
  })

  it('should leave inactive tabs ink.faint, turning ink on hover', () => {
    render(tabs('pill'))
    const tab = screen.getByRole('tab', { name: 'Two' })
    expect(declarations(tab).color).toBe(token('colors', 'ink.faint'))
    expect(declarations(tab, ':hover').color).toBe(token('colors', 'ink'))
  })

  it('should underline the active line tab in brand', () => {
    render(tabs('line'))
    expect(declarations(screen.getByRole('tab', { name: 'One' }), '[aria-selected=true]')['border-color']).toBe(
      token('colors', 'brand'),
    )
  })

  it('should draw the focus outline on a focused tab', () => {
    render(tabs('line'))
    expect(declarations(screen.getByRole('tab', { name: 'One' }), ':focus-visible')).toMatchObject(FOCUS_OUTLINE)
  })
})

describe('forge SegmentedControl', () => {
  it('should sit in the same subtle well as the pill tabs', () => {
    render(<SegmentedControl options={OPTIONS} value="list" onChange={vi.fn()} />)
    expect(declarations(screen.getByRole('tablist'))).toMatchObject({
      background: token('colors', 'surface.subtle'),
      padding: '5px',
    })
  })

  it('should dim the inactive segment to ink.faint and show the chosen one in ink', () => {
    render(<SegmentedControl options={OPTIONS} value="list" onChange={vi.fn()} />)
    expect(declarations(screen.getByRole('tab', { name: 'Grid' })).color).toBe(token('colors', 'ink.faint'))
    expect(declarations(screen.getByRole('tab', { name: 'List' }), '[aria-selected=true]').color).toBe(
      token('colors', 'ink'),
    )
  })

  it('should draw the focus outline rather than a grey ring', () => {
    render(<SegmentedControl options={OPTIONS} value="list" onChange={vi.fn()} />)
    expect(declarations(screen.getByRole('tab', { name: 'Grid' }), ':focus-visible')).toMatchObject(FOCUS_OUTLINE)
  })

  it('should still pick a segment on click', async () => {
    const onChange = vi.fn()
    const { user } = render(<SegmentedControl options={OPTIONS} value="list" onChange={onChange} />)
    await user.click(screen.getByRole('tab', { name: 'Grid' }))
    expect(onChange).toHaveBeenCalledWith('grid')
  })

  it('should keep the classic canvas well with its border', () => {
    render(
      <Classic>
        <SegmentedControl options={OPTIONS} value="list" onChange={vi.fn()} />
      </Classic>,
    )
    expect(declarations(screen.getByRole('tablist'))).toMatchObject({
      background: token('colors', 'surface.canvas'),
      'border-color': token('colors', 'border.subtle'),
    })
  })
})
