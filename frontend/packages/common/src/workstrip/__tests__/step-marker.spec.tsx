import { describe, expect, it } from 'vitest'
import { ThemeProvider } from '@chakra-ui/react'
import { classicTheme } from '@blacksmith/ui-kit/theme'
import { declarations, render } from '@blacksmith/test-utils'
import type { PipelineStepState } from '../types'
import { StepMarker } from '../step-marker'

const color = (name: string) => `var(--chakra-colors-${name.replace('.', '-')})`

function renderMarker(state: PipelineStepState) {
  const { container } = render(<StepMarker state={state} tone="success" isLive={false} />)
  return container.querySelector('[data-state]')
}

describe('forge step marker', () => {
  it('should draw every dot at 18px on the paper surface', () => {
    const dot = renderMarker('todo')
    expect(declarations(dot)).toMatchObject({ width: '18px', height: '18px', background: color('surface.paper') })
  })

  it('should outline a pending step with a dashed line', () => {
    const dot = renderMarker('todo')
    expect(dot).toHaveAttribute('data-state', 'todo')
    expect(declarations(dot)).toMatchObject({ border: '1.5px dashed' })
    expect(declarations(dot)['border-color']).toContain(color('ink.faint'))
  })

  it('should fill a done step in success with a dark tick', () => {
    const dot = renderMarker('done')
    expect(declarations(dot, '[data-state="done"]')).toMatchObject({
      border: 'var(--chakra-borders-none)',
      background: color('success'),
      color: color('accent.contrast'),
    })
    expect(dot?.querySelector('svg')).not.toBeNull()
  })

  it('should ring the current step in green with a green centre', () => {
    const dot = renderMarker('active')
    expect(declarations(dot, '[data-state="active"]')).toMatchObject({
      border: '1.5px solid',
      'border-color': color('success'),
    })
    const centre = dot?.querySelector('[data-centre]')
    expect(centre).not.toBeNull()
    expect(declarations(dot, '[data-state="active"] [data-centre]')).toMatchObject({ background: color('success') })
  })

  it('should keep the classic 22px marker under the classic theme', () => {
    const { container } = render(
      <ThemeProvider theme={classicTheme}>
        <StepMarker state="todo" tone="success" isLive={false} />
      </ThemeProvider>,
    )
    const dot = container.querySelector('[data-state]')
    expect(declarations(dot)).toMatchObject({ width: '22px', height: '22px' })
    expect(declarations(dot, '[data-state="done"]')).toEqual({})
  })
})
