import type { ReactNode } from 'react'
import { describe, expect, it } from 'vitest'
import { screen, within } from '@testing-library/react'
import { render } from '@blacksmith/test-utils'
import { StudioBarContent, StudioBarContext, StudioBarSlot, useStudioBar, useStudioBarState } from '..'

function FilledMark() {
  return <span>{useStudioBar()?.isFilled ? 'filled' : 'empty'}</span>
}

function Studio({ page }: { page: ReactNode }) {
  return (
    <StudioBarContext.Provider value={useStudioBarState()}>
      <header data-testid="bar">
        <StudioBarSlot />
        <FilledMark />
      </header>
      <main>{page}</main>
    </StudioBarContext.Provider>
  )
}

describe('StudioBarContent', () => {
  it('should draw the page title and actions in the bar while the page is open', () => {
    const view = render(
      <Studio
        page={<StudioBarContent title="Configuration management" actions={<button type="button">Details</button>} />}
      />,
    )

    const bar = screen.getByTestId('bar')
    expect(within(bar).getByText('Configuration management')).toBeInTheDocument()
    expect(within(bar).getByRole('button', { name: 'Details' })).toBeInTheDocument()
    expect(within(bar).getByText('filled')).toBeInTheDocument()

    view.rerender(<Studio page={null} />)
    expect(screen.queryByText('Configuration management')).not.toBeInTheDocument()
    expect(within(bar).getByText('empty')).toBeInTheDocument()
  })

  it('should lead the title with the way back to where the page sits', () => {
    render(<Studio page={<StudioBarContent title="Sprint 7" trail={[{ label: 'Work', to: '/ledger/sprints' }]} />} />)

    const bar = screen.getByTestId('bar')
    expect(within(bar).getByRole('link', { name: 'Work' })).toHaveAttribute('href', '/ledger/sprints')
    expect(within(bar).getByText('Sprint 7')).toBeInTheDocument()
  })

  it('should draw nothing outside a studio', () => {
    render(<StudioBarContent title="Configuration management" />)
    expect(screen.queryByText('Configuration management')).not.toBeInTheDocument()
  })
})
