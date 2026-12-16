import { describe, expect, it } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { Button } from '../../atoms/button'
import { ActionDock, ActionDockDivider } from './action-dock'

describe('ActionDock', () => {
  it('should show what it was given', () => {
    render(
      <ActionDock>
        <Button>Map</Button>
        <Button>Stop run</Button>
      </ActionDock>,
    )

    expect(screen.getByRole('button', { name: 'Map' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Stop run' })).toBeInTheDocument()
  })

  it('should float over the page rather than push it around', () => {
    // The whole point of a dock: it sits on top of the surface it
    // belongs to, so the page below keeps its full height.
    const { container } = render(
      <ActionDock>
        <Button>Map</Button>
      </ActionDock>,
    )

    expect(container.firstElementChild).toHaveStyle({ position: 'absolute' })
  })

  it('should let a caller move it', () => {
    // Bottom-centre is the default, not the rule — a pane with its
    // own chrome at the bottom needs somewhere else to put it.
    const { container } = render(
      <ActionDock top="md" bottom="auto">
        <Button>Map</Button>
      </ActionDock>,
    )

    expect(container.firstElementChild).toHaveStyle({ bottom: 'auto' })
  })

  it('should draw a separator with a height to draw against', () => {
    // A bare Divider in a flex row has none and renders as nothing,
    // which is the whole reason this is an export rather than two
    // lines at each call site.
    const { container } = render(<ActionDockDivider />)

    expect(container.firstElementChild).toHaveStyle({ height: '18px' })
  })
})
