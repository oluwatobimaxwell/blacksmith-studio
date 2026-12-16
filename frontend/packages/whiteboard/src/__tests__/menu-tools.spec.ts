import { describe, expect, it } from 'vitest'
import { BAR_TOOLS, BOARD_TOOLS } from '../chrome/utils/board-tools'
import { menuToolsOf } from '../chrome/utils/menu-tools'
import { registerElements } from '../elements/register-elements'

registerElements()

const option = (tool: string) => BOARD_TOOLS.find((each) => each.tool === tool)!

describe('menu tools', () => {
  it('should list every shape kind, then the arrow and the table, in the shapes menu', () => {
    const items = menuToolsOf(option('make:shape'))
    expect(items?.[0].tool).toBe('make:shape:rounded')
    expect(items?.map((item) => item.tool)).toContain('make:shape:cloud')
    expect(items?.slice(-2)).toMatchObject([
      { tool: 'make:arrow', label: 'Arrow', key: 'A' },
      { tool: 'make:table', label: 'Table', key: 'B' },
    ])
  })

  it('should keep the arrow and the table off the bar itself', () => {
    expect(BAR_TOOLS.map((each) => each.tool)).not.toContain('make:arrow')
    expect(BAR_TOOLS.map((each) => each.tool)).not.toContain('make:table')
  })

  it('should give a plain tool no menu', () => {
    expect(menuToolsOf(option('make:note'))).toBeNull()
  })
})
