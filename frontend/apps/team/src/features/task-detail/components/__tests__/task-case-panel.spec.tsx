import { describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { render } from '@blacksmith/test-utils'
import { server } from '@/__tests__/mocks/server'
import { qaRecord } from '@/shared/components/qa-checklist/__tests__/fixtures'
import { TaskCasePanel } from '../task-case-panel'

const API = import.meta.env.VITE_API_URL || 'http://localhost:8000'

describe('TaskCasePanel', () => {
  it('should read the case on its own, with the way to the next one', async () => {
    server.use(
      http.get(`${API}/api/tasks/:id/qa/cases/:caseId/`, () =>
        HttpResponse.json(
          qaRecord('t1', { title: 'Saves the draft', next: { id: 't2', title: 'Restores it' }, total: 2 }),
        ),
      ),
    )
    render(<TaskCasePanel taskId="task-1" caseId="t1" onSelectCase={vi.fn()} />)

    expect(await screen.findByText('Saves the draft')).toBeInTheDocument()
    expect(screen.getByText('1 of 2')).toBeInTheDocument()
  })

  it('should show the case taking shape while it loads', () => {
    server.use(http.get(`${API}/api/tasks/:id/qa/cases/:caseId/`, () => new Promise(() => {})))
    render(<TaskCasePanel taskId="task-1" caseId="t1" onSelectCase={vi.fn()} />)

    expect(screen.getByLabelText('Loading the test case')).toBeInTheDocument()
  })

  it('should say when the case is no longer on the checklist', async () => {
    server.use(http.get(`${API}/api/tasks/:id/qa/cases/:caseId/`, () => HttpResponse.json({}, { status: 404 })))
    render(<TaskCasePanel taskId="task-1" caseId="gone" onSelectCase={vi.fn()} />)

    expect(await screen.findByText('This test case is gone', undefined, { timeout: 5000 })).toBeInTheDocument()
  })
})
