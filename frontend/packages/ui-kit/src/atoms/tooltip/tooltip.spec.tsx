import { describe, expect, it } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { Button } from '../button'
import { Tooltip } from './tooltip'

describe('Tooltip', () => {
  it('should render the trigger child', () => {
    render(
      <Tooltip label="Helpful tip">
        <Button>Hover me</Button>
      </Tooltip>,
    )
    expect(screen.getByRole('button', { name: 'Hover me' })).toBeInTheDocument()
  })

  it('should not show the tooltip label initially', () => {
    render(
      <Tooltip label="Helpful tip">
        <Button>Trigger</Button>
      </Tooltip>,
    )
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
  })

  it('should reveal the tooltip on hover', async () => {
    const { user } = render(
      <Tooltip label="Hover label" openDelay={0}>
        <Button>Trigger</Button>
      </Tooltip>,
    )
    await user.hover(screen.getByRole('button', { name: 'Trigger' }))
    expect(await screen.findByText('Hover label')).toBeInTheDocument()
  })

  it('should reveal the tooltip on focus', async () => {
    const { user } = render(
      <Tooltip label="Focus label" openDelay={0}>
        <Button>Trigger</Button>
      </Tooltip>,
    )
    await user.tab()
    expect(await screen.findByText('Focus label')).toBeInTheDocument()
  })

  it('should match snapshot', () => {
    const { container } = render(
      <Tooltip label="Snap">
        <Button>Trigger</Button>
      </Tooltip>,
    )
    expect(container.firstChild).toMatchSnapshot()
  })
})
