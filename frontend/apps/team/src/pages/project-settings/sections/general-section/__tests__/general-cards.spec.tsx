import { describe, expect, it } from 'vitest'
import { http, HttpResponse } from 'msw'
import { screen, waitFor } from '@testing-library/react'
import { render } from '@blacksmith/test-utils'
import { server } from '@/__tests__/mocks/server'
import { buildProject } from '@/__tests__/mocks/fixtures'
import { GeneralCards } from '../components/general-cards'

const API = import.meta.env.VITE_API_URL || 'http://localhost:8000'

const project = () =>
  buildProject({
    id: 'p-1',
    name: 'Harbour',
    effective_specialization: 'fullstack',
    effective_archetype: 'craft-senior',
  })

describe('GeneralCards', () => {
  it('should show their focus and never an archetype', () => {
    render(<GeneralCards project={project()} canEditProject />)

    expect(screen.getByText('Your focus')).toBeInTheDocument()
    expect(screen.queryByText(/archetype/i)).toBeNull()
    expect(screen.queryByText(/craft senior/i)).toBeNull()
  })

  it('should let a member change their own focus but not the project', () => {
    render(<GeneralCards project={project()} canEditProject={false} />)

    expect(screen.queryByRole('textbox', { name: /name/i })).toBeNull()
    expect(screen.getByRole('button', { name: /full-stack/i })).toBeInTheDocument()
  })

  it('should save a new focus, and only that, from the one save bar', async () => {
    const saved: unknown[] = []
    server.use(
      http.post(`${API}/api/projects/:id/membership/setup/`, async ({ request }) => {
        saved.push(await request.json())
        return HttpResponse.json(project())
      }),
    )
    const { user } = render(<GeneralCards project={project()} canEditProject />)

    await user.click(screen.getByRole('button', { name: /full-stack/i }))
    await user.click(await screen.findByRole('button', { name: /^frontend/i }))
    await user.click(screen.getByRole('button', { name: /save/i }))

    await waitFor(() => expect(saved).toEqual([{ specialization: 'frontend' }]))
  })
})
