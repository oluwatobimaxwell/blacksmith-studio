import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import type { ScreenErrorPageProps } from '../errors/screen-error-page-props'
import type { Studio } from '../root/studio'
import { StudioValueContext } from '../root/studio-value-context'
import { appRouting } from '../router/app-routing'
import { buildPath } from '../router/build-path'
import { startRoute } from '../router/start-route'

enum Path {
  Tickets = '/',
  Ticket = '/tickets/:id',
}

function TicketPage() {
  return <p>Ticket {useParams().id}</p>
}

const routes = [
  { path: Path.Tickets, element: <Link to={buildPath(Path.Ticket, { id: 't 1' })}>First</Link> },
  { path: Path.Ticket, lazy: async () => ({ Component: TicketPage }) },
]

const saveRoute = vi.fn(async () => ({}))
const reportError = vi.fn()

function ErrorPage({ error }: ScreenErrorPageProps) {
  return <p>Went wrong: {(error as Error).message}</p>
}

function Broken(): never {
  throw new Error('No tickets')
}

/** Inside Studio's line, as `renderApp` puts it. */
const inStudio = (routed: ReactNode) =>
  render(
    <StudioValueContext.Provider
      value={{ studio: { saveRoute, reportError } as unknown as Studio, context: {} as never }}
    >
      {routed}
    </StudioValueContext.Provider>,
  )

describe('appRouting', () => {
  afterEach(() => {
    window.history.replaceState(null, '', '/')
    saveRoute.mockClear()
    reportError.mockClear()
  })

  it('should start on the route in the address fragment, and on / without one', () => {
    expect(startRoute('#/cards/milestone')).toBe('/cards/milestone')
    expect(startRoute('')).toBe('/')
    expect(startRoute('#cards')).toBe('/')
  })

  it("should open the app's pages on the route Studio names, loading the page when it opens", async () => {
    window.history.replaceState(null, '', '/#/tickets/t1')

    inStudio(appRouting(routes, ErrorPage))

    expect(await screen.findByText('Ticket t1')).toBeTruthy()
  })

  it('should link to a page with its parameters filled in', async () => {
    inStudio(appRouting(routes, ErrorPage))

    expect((await screen.findByText('First')).getAttribute('href')).toBe('/tickets/t%201')
  })

  it('should tell Studio each route the app goes to, and follow Studio to another', async () => {
    inStudio(appRouting(routes, ErrorPage))

    fireEvent.click(await screen.findByText('First'))
    expect(await screen.findByText('Ticket t 1')).toBeTruthy()
    await waitFor(() => expect(saveRoute).toHaveBeenLastCalledWith('/tickets/t%201'))

    act(() => {
      window.location.hash = '#/'
    })
    expect(await screen.findByText('First')).toBeTruthy()
  })

  it('should still route one component, as apps made before pages are', () => {
    inStudio(appRouting(() => <p>One screen</p>, ErrorPage))

    expect(screen.getByText('One screen')).toBeTruthy()
  })

  it('should show the error page when a page throws, and tell Studio', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    inStudio(appRouting([{ path: Path.Tickets, element: <Broken /> }], ErrorPage))

    expect(await screen.findByText('Went wrong: No tickets')).toBeTruthy()
    expect(reportError).toHaveBeenCalledWith(expect.objectContaining({ message: 'No tickets' }))
  })

  it('should show the error page when one component throws, and tell Studio', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    inStudio(appRouting(Broken, ErrorPage))

    expect(screen.getByText('Went wrong: No tickets')).toBeTruthy()
    expect(reportError).toHaveBeenCalledWith(expect.objectContaining({ message: 'No tickets' }))
  })
})
