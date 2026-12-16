/** A frame's side panel: whatever opens a hosted panel inside it draws there, the newest on top. */
import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { Page } from '../page'
import { HostedPanel } from './hosted-panel'
import { PanelHost } from './panel-host'

function frame(open: { first: boolean; second: boolean }) {
  return (
    <PanelHost headerHeight="56px">
      <div data-testid="frame">page</div>
      <HostedPanel isOpen={open.first} header="First">
        <div>first panel</div>
      </HostedPanel>
      <HostedPanel isOpen={open.second} header="Second">
        <div>second panel</div>
      </HostedPanel>
    </PanelHost>
  )
}

describe('PanelHost', () => {
  it('should draw the panel opened last, and bring back the one under it once that closes', () => {
    const { rerender } = render(frame({ first: true, second: false }))
    expect(screen.getByText('first panel')).toBeTruthy()

    rerender(frame({ first: true, second: true }))
    expect(screen.getByText('second panel')).toBeTruthy()
    expect(screen.queryByText('first panel')).toBeNull()

    rerender(frame({ first: true, second: false }))
    expect(screen.getByText('first panel')).toBeTruthy()
  })

  it('should take a page’s detail into the frame’s panel', () => {
    render(
      <PanelHost>
        <Page detail={<div>the detail</div>} isDetailOpen detailHeader="Detail">
          <div>the page</div>
        </Page>
      </PanelHost>,
    )

    expect(screen.getByText('the page')).toBeTruthy()
    expect(screen.getByText('the detail')).toBeTruthy()
  })

  it('should draw nothing for a hosted panel outside a host', () => {
    render(
      <HostedPanel isOpen header="Alone">
        <div>nowhere</div>
      </HostedPanel>,
    )

    expect(screen.queryByText('nowhere')).toBeNull()
  })
})
