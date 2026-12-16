import { describe, expect, it } from 'vitest'
import { renderRoute, screen } from '@blacksmith/test-utils'
import userEvent from '@testing-library/user-event'
import OrganizationPage from '../organization'

function renderPage() {
  return renderRoute([{ path: '/organization', element: <OrganizationPage /> }], { initialEntries: ['/organization'] })
}

describe('OrganizationPage', () => {
  it('should render the org name and member roster', async () => {
    renderPage()
    expect(await screen.findByRole('heading', { name: /forge collective/i })).toBeInTheDocument()
    expect(await screen.findByText('ada@team.dev')).toBeInTheDocument()
    expect(screen.getByText('newbie@team.dev')).toBeInTheDocument()
  })

  it('should mark pending invites distinctly from active members', async () => {
    renderPage()
    await screen.findByText('ada@team.dev')
    expect(screen.getByText(/^invited$/i)).toBeInTheDocument()
    expect(screen.getByText(/^active$/i)).toBeInTheDocument()
  })

  it('should open the invite modal from the header action', async () => {
    renderPage()
    await screen.findByText('ada@team.dev')
    await userEvent.click(screen.getByRole('button', { name: /invite member/i }))
    expect(await screen.findByRole('button', { name: /send invite/i })).toBeInTheDocument()
    expect(screen.getByLabelText(/email/i)).toBeInTheDocument()
  })
})
