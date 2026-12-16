/**
 * Making a repository, and the grant that lets us.
 *
 * Connecting GitHub authorises us to act as them; it hands us nothing
 * to act with. The token carries the App's installations and nothing
 * else, so on an account with no installation this step refuses every
 * time — which is what a newly connected apprentice met, with no way
 * out of it from where they stood.
 */
import { describe, expect, it } from 'vitest'
import userEvent from '@testing-library/user-event'
import { render, screen, waitFor } from '@blacksmith/test-utils'
import { delay, http, HttpResponse } from 'msw'
import { server } from '@/__tests__/mocks/server'
import { CreateRepoForm } from '@blacksmith/common/repo-select'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'
const INSTALL_URL = 'https://github.com/apps/lars-blacksmith-experience/installations/new'

function serveConnection() {
  server.use(
    http.get(`${API_URL}/api/github/connection/`, () =>
      HttpResponse.json({
        id: 'c1',
        github_user_id: 1,
        github_username: 'tobi',
        github_avatar_url: '',
      }),
    ),
    http.get(`${API_URL}/api/github/orgs/`, () => HttpResponse.json([])),
  )
}

/** The install answer, and how many times it has been asked for —
 *  the second ask is the whole point of "I've done it". */
function serveInstallation(...answers: boolean[]) {
  let asked = 0
  server.use(
    http.get(`${API_URL}/api/github/installation/`, () => {
      const installed = answers[Math.min(asked, answers.length - 1)]
      asked += 1
      return HttpResponse.json({
        installed,
        install_url: INSTALL_URL,
      })
    }),
  )
}

function serveCreateRefusal() {
  server.use(
    http.post(`${API_URL}/api/github/repos/`, () =>
      HttpResponse.json(
        {
          detail: 'Blacksmith needs access to your GitHub account.',
          code: 'github_permission_required',
          install_url: INSTALL_URL,
        },
        { status: 403 },
      ),
    ),
  )
}

function renderForm() {
  render(<CreateRepoForm onCreated={() => {}} onCancel={() => {}} />)
}

describe('CreateRepoForm · the access it needs', () => {
  it('should ask for the install before they type anything', async () => {
    // The refusal is knowable up front. Letting them name a
    // repository and press a button first only moves the same dead
    // end further down the step.
    serveConnection()
    serveInstallation(false)
    renderForm()

    expect(await screen.findByRole('link', { name: /install on github/i })).toHaveAttribute('href', INSTALL_URL)
  })

  it('should not offer to create one it cannot create', async () => {
    serveConnection()
    serveInstallation(false)
    renderForm()

    await screen.findByRole('link', { name: /install on github/i })
    expect(screen.getByRole('button', { name: /create repository/i })).toBeDisabled()
  })

  it('should let them through once they have installed it', async () => {
    // Nothing comes back from GitHub to tell us — the install lands
    // on GitHub's own page — so the answer is re-read when they say
    // they are done.
    serveConnection()
    serveInstallation(false, true)
    renderForm()

    await userEvent.click(await screen.findByRole('button', { name: /i've done it/i }))

    await waitFor(() => {
      expect(screen.queryByRole('link', { name: /install on github/i })).not.toBeInTheDocument()
    })
  })

  it('should stay out of the way of somebody who has it already', async () => {
    // The prompt flashing at people who need no install is its own
    // bug: `undefined` means unanswered, not missing.
    serveConnection()
    serveInstallation(true)
    server.use(http.get(`${API_URL}/api/github/orgs/`, () => HttpResponse.json([])))
    renderForm()

    await userEvent.type(await screen.findByLabelText(/new repository/i), 'harbour')

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /create repository/i })).toBeEnabled()
    })
    expect(screen.queryByRole('link', { name: /install on github/i })).not.toBeInTheDocument()
  })

  it('should ask for it again when the server refuses anyway', async () => {
    // An install scoped to selected repositories, or one revoked
    // between the two calls. Believing our own earlier answer over
    // GitHub's refusal is how the dead end comes back.
    serveConnection()
    serveInstallation(true)
    serveCreateRefusal()
    renderForm()

    const field = await screen.findByLabelText(/new repository/i)
    await userEvent.type(field, 'harbour')
    const create = screen.getByRole('button', { name: /create repository/i })
    // The name is checked on GitHub before the button will create.
    await waitFor(() => expect(create).toBeEnabled())
    await userEvent.click(create)

    expect(await screen.findByRole('link', { name: /install on github/i })).toBeInTheDocument()
  })

  it('should offer a free name when the one typed is taken', async () => {
    serveConnection()
    serveInstallation(true)
    server.use(
      http.get(`${API_URL}/api/github/repos/availability/`, () =>
        HttpResponse.json({ name: 'harbour', is_available: false, suggestion: 'harbour-3' }),
      ),
    )
    renderForm()

    await userEvent.type(await screen.findByLabelText(/new repository/i), 'harbour')
    await userEvent.click(await screen.findByRole('button', { name: /use harbour-3/i }))

    expect(screen.getByLabelText(/new repository/i)).toHaveValue('harbour-3')
  })

  it('should swap a suggested name they already hold before showing it', async () => {
    serveConnection()
    serveInstallation(true)
    server.use(
      http.get(`${API_URL}/api/github/repos/availability/`, ({ request }) => {
        const name = new URL(request.url).searchParams.get('name')
        return HttpResponse.json(
          name === 'clinic'
            ? { name, is_available: false, suggestion: 'clinic-2' }
            : { name, is_available: true, suggestion: '' },
        )
      }),
    )
    render(<CreateRepoForm onCreated={() => {}} onCancel={() => {}} initialName="clinic" />)

    expect(await screen.findByLabelText(/new repository/i)).toHaveValue('clinic-2')
  })
})

describe('CreateRepoForm · whose account it goes on', () => {
  it('should create it in an organisation they pick, checking the name there', async () => {
    serveConnection()
    serveInstallation(false)
    const checked: string[] = []
    let sent: unknown = null
    server.use(
      http.get(`${API_URL}/api/github/orgs/`, () =>
        HttpResponse.json([{ id: '7', login: 'harbour-labs', avatar_url: '' }]),
      ),
      http.get(`${API_URL}/api/github/repos/availability/`, ({ request }) => {
        const url = new URL(request.url)
        checked.push(`${url.searchParams.get('owner') ?? 'tobi'}/${url.searchParams.get('name')}`)
        return HttpResponse.json({ name: url.searchParams.get('name'), is_available: true, suggestion: '' })
      }),
      http.post(`${API_URL}/api/github/repos/`, async ({ request }) => {
        sent = await request.json()
        return HttpResponse.json(
          {
            id: '1',
            name: 'harbour',
            full_name: 'harbour-labs/harbour',
            visibility: 'private',
            language: '',
            pushed_at: '',
            description: '',
          },
          { status: 201 },
        )
      }),
    )
    renderForm()

    await userEvent.click((await screen.findAllByText('Personal'))[0]!)
    await userEvent.click(await screen.findByRole('menuitem', { name: /harbour-labs/i }))
    await userEvent.type(screen.getByLabelText('New repository'), 'harbour')

    expect(await screen.findByText('Creates github.com/harbour-labs/harbour')).toBeInTheDocument()
    expect(checked).toContain('harbour-labs/harbour')
    await userEvent.click(screen.getByRole('button', { name: 'Create repository' }))
    await waitFor(() => expect(sent).toEqual({ name: 'harbour', private: true, owner: 'harbour-labs' }))
  })

  it('should not create one until it knows whose account it goes on', async () => {
    serveConnection()
    serveInstallation(true)
    server.use(
      http.get(`${API_URL}/api/github/orgs/`, async () => {
        await delay(1500)
        return HttpResponse.json([])
      }),
      http.get(`${API_URL}/api/github/repos/availability/`, () =>
        HttpResponse.json({ name: 'harbour', is_available: true, suggestion: '' }),
      ),
    )
    renderForm()

    await userEvent.type(await screen.findByLabelText(/new repository/i), 'harbour')
    await new Promise((resolve) => setTimeout(resolve, 600))
    const create = screen.getByRole('button', { name: /create repository/i })
    expect(create).toBeDisabled()

    await waitFor(() => expect(create).toBeEnabled(), { timeout: 2500 })
  })

  it('should offer to add an organisation from the owner list', async () => {
    serveConnection()
    serveInstallation(true)
    server.use(http.get(`${API_URL}/api/github/orgs/`, () => HttpResponse.json([])))
    renderForm()

    await userEvent.click((await screen.findAllByText('Personal'))[0]!)

    expect(await screen.findByRole('menuitem', { name: /add a github organisation/i })).toBeInTheDocument()
  })
})
