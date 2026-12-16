import { http, HttpResponse } from 'msw'
import { buildAssistantMessage } from '../fixtures'
import { getMockState, patchMockState } from '../state'

const API_URL = 'http://localhost:8000'

export const planHandlers = [
  http.get(`${API_URL}/api/ai/plans/`, () => {
    const { plan } = getMockState()
    const results = plan ? [plan] : []
    return HttpResponse.json({
      count: results.length,
      next: null,
      previous: null,
      results,
    })
  }),

  http.get(`${API_URL}/api/ai/plans/:id/`, ({ params }) => {
    const { plan } = getMockState()
    if (!plan || params.id !== plan.id) {
      return HttpResponse.json({ detail: 'Not found.' }, { status: 404 })
    }
    return HttpResponse.json(plan)
  }),

  http.post(`${API_URL}/api/ai/plans/:id/accept/`, () => {
    const state = getMockState()
    if (!state.plan) {
      return HttpResponse.json({ detail: 'No plan.' }, { status: 404 })
    }
    const accepted = {
      ...state.plan,
      status: 'accepted' as const,
      accepted_at: new Date().toISOString(),
    }
    patchMockState({
      plan: accepted,
      project: { ...state.project, setup_status: 'complete' as const },
    })
    state.messages.push(
      buildAssistantMessage('Welcome to the team, Tobi.', {
        id: 'msg-welcome',
        created_at: new Date().toISOString(),
      }),
    )
    return HttpResponse.json(accepted)
  }),

  http.post(`${API_URL}/api/ai/plans/:id/defer/`, () => {
    const { plan } = getMockState()
    if (!plan) {
      return HttpResponse.json({ detail: 'No plan.' }, { status: 404 })
    }
    return HttpResponse.json(plan)
  }),
]
