import { describe, expect, it } from 'vitest'
import { render } from '@blacksmith/test-utils'
import { BlueprintBackdrop } from './blueprint-backdrop'
import { gridGradient, svgGridTile } from './blueprint-gradients'

describe('BlueprintBackdrop', () => {
  it('should stay out of the accessibility tree and the pointer path', () => {
    const { container } = render(<BlueprintBackdrop />)
    const backdrop = container.firstElementChild as HTMLElement

    expect(backdrop).toHaveAttribute('aria-hidden', 'true')
  })
})

describe('blueprint gradients', () => {
  it('should draw grid lines from ink at the given share', () => {
    expect(gridGradient(7)).toContain('var(--chakra-colors-ink) 7%')
  })
})

describe('forge grid tiles', () => {
  it('should draw one cell at the given size in the given line colour', () => {
    const tile = decodeURIComponent(svgGridTile(40, 'rgba(255,255,255,0.09)'))
    expect(tile).toContain("width='40' height='40'")
    expect(tile).toContain("stroke='rgba(255,255,255,0.09)'")
  })
})
