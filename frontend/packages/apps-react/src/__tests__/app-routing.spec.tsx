import { render, screen } from '@testing-library/react'
import { Link, useParams } from 'react-router-dom'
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

describe('appRouting', () => {
  afterEach(() => window.history.replaceState(null, '', '/'))

  it('should start on the route in the address fragment, and on / without one', () => {
    expect(startRoute('#/cards/milestone')).toBe('/cards/milestone')
    expect(startRoute('')).toBe('/')
    expect(startRoute('#cards')).toBe('/')
  })

  it("should open the app's pages on the route Studio names, loading the page when it opens", async () => {
    window.history.replaceState(null, '', '/#/tickets/t1')

    render(<>{appRouting(routes)}</>)

    expect(await screen.findByText('Ticket t1')).toBeTruthy()
  })

  it('should link to a page with its parameters filled in', async () => {
    render(<>{appRouting(routes)}</>)

    expect((await screen.findByText('First')).getAttribute('href')).toBe('/tickets/t%201')
  })

  it('should still route one component, as apps made before pages are', () => {
    render(
      <>
        {appRouting(() => (
          <p>One screen</p>
        ))}
      </>,
    )

    expect(screen.getByText('One screen')).toBeTruthy()
  })
})
