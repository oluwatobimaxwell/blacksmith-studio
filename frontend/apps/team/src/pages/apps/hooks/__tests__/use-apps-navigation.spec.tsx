import { describe, expect, it } from 'vitest'
import { renderRoute, screen } from '@blacksmith/test-utils'
import { Path } from '@/router/paths'
import { useAppsNavigation } from '../use-apps-navigation'

function Probe({ where }: { where: string }) {
  const { close, toList } = useAppsNavigation()
  return (
    <>
      <span>{where}</span>
      <button onClick={close}>Close</button>
      <button onClick={toList}>Apps</button>
    </>
  )
}

const routes = [
  { path: Path.Overview, element: <Probe where="overview" /> },
  { path: '/:workspaceId/tickets', element: <Probe where="tickets" /> },
  { path: Path.Apps, element: <Probe where="list" /> },
  { path: Path.AppDetail, element: <Probe where="detail" /> },
]

/** Opened from the tickets page, Apps' list first, then an app from the list. */
async function openAnAppFromTheList() {
  const rendered = renderRoute(routes, { initialEntries: ['/w/tickets'] })
  const backgroundLocation = rendered.router.state.location
  await rendered.router.navigate('/w/apps', { state: { backgroundLocation } })
  await rendered.router.navigate('/w/apps/acme.roadmap', { state: { backgroundLocation, fromList: true } })
  return rendered
}

describe('useAppsNavigation', () => {
  it('should close Apps from an app opened from the list, back to the page Apps opened over', async () => {
    const { user } = await openAnAppFromTheList()

    await user.click(await screen.findByRole('button', { name: 'Close' }))

    expect(await screen.findByText('tickets')).toBeInTheDocument()
  })

  it('should step back to the list from an app opened from it', async () => {
    const { user, router } = await openAnAppFromTheList()

    await user.click(await screen.findByRole('button', { name: 'Apps' }))

    expect(await screen.findByText('list')).toBeInTheDocument()
    expect(router.state.location.state).toMatchObject({ backgroundLocation: { pathname: '/w/tickets' } })
  })

  it('should open the list from an app reached by its address, and close to the overview', async () => {
    const { user } = renderRoute(routes, { initialEntries: ['/w/apps/acme.roadmap'] })

    await user.click(await screen.findByRole('button', { name: 'Apps' }))
    expect(await screen.findByText('list')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Close' }))
    expect(await screen.findByText('overview')).toBeInTheDocument()
  })
})
