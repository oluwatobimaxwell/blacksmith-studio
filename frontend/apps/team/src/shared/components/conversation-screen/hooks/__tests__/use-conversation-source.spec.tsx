import type { ReactNode } from 'react'
import { describe, expect, it } from 'vitest'
import { http, HttpResponse } from 'msw'
import { renderHook, TestProviders, waitFor } from '@blacksmith/test-utils'
import { ConversationKindEnum, type Conversation, type Participant } from '@blacksmith/api'
import { CONVERSATION_ID, PROJECT_ID, buildConversation } from '@/__tests__/mocks/fixtures'
import { patchMockState } from '@/__tests__/mocks/state'
import { server } from '@/__tests__/mocks/server'
import { useConversationSource } from '@blacksmith/common/conversation-screen/hooks'

const API = import.meta.env.VITE_API_URL || 'http://localhost:8000'

const SELF_ID = 1
const TARGET_ID = 42

const wrapper = ({ children }: { children: ReactNode }) => <TestProviders>{children}</TestProviders>

function participant(id: string, user: number | null, agentSlug = ''): Participant {
  return {
    id,
    user,
    agent_slug: agentSlug as Participant['agent_slug'],
    role_in_convo: 'member' as Participant['role_in_convo'],
    created_at: '2026-05-13T00:00:00Z',
  }
}

function dm(id: string, participants: Participant[]): Conversation {
  return buildConversation({
    id,
    kind: ConversationKindEnum.ONE_TO_ONE,
    project: PROJECT_ID,
    participants,
  })
}

function memberFindOrCreate() {
  return {
    kind: ConversationKindEnum.ONE_TO_ONE,
    projectId: PROJECT_ID,
    agentSlugs: [],
    memberIds: [String(TARGET_ID)],
  }
}

describe('useConversationSource', () => {
  it('should forward memberIds so a member-mode DM resolves', async () => {
    // Regression guard: the hook rebuilds the find-or-create config
    // field-by-field, so a dropped `memberIds` silently disables
    // find-or-create and leaves the composer stuck disabled.
    patchMockState({
      conversations: [dm('dm-with-target', [participant('a', SELF_ID), participant('b', TARGET_ID)])],
    })
    const { result } = renderHook(() => useConversationSource({ findOrCreate: memberFindOrCreate() }), { wrapper })
    await waitFor(() => expect(result.current.conversationId).toBe('dm-with-target'))
  })

  it('should create a member-mode DM when none exists', async () => {
    patchMockState({ conversations: [] })
    const { result } = renderHook(() => useConversationSource({ findOrCreate: memberFindOrCreate() }), { wrapper })
    await waitFor(() => expect(result.current.conversationId).toBe(CONVERSATION_ID))
  })

  it('should short-circuit find-or-create when an id is passed', async () => {
    const { result } = renderHook(() => useConversationSource({ conversationId: 'explicit-id' }), { wrapper })
    expect(result.current.conversationId).toBe('explicit-id')
    expect(result.current.isBootstrapping).toBe(false)
  })

  /* The scope tests below assert on the outgoing request rather than
   * the resolved conversation: what broke was the request body, and a
   * mock that answers every lookup the same way cannot tell the two
   * threads apart. */
  function captureRequests() {
    const bodies: Record<string, unknown>[] = []
    server.use(
      http.post(`${API}/api/ai/conversations/get-or-create/`, async ({ request }) => {
        bodies.push((await request.json()) as Record<string, unknown>)
        return HttpResponse.json(buildConversation({ id: CONVERSATION_ID, project: PROJECT_ID }))
      }),
    )
    return bodies
  }

  it('should carry the sprint the caller asked about', async () => {
    /* A thread opened from a sprint has to reach that sprint's
     * conversation, not the reader's ordinary DM with the EM. The hook
     * rebuilt the config field by field, so the sprint arrived here and
     * left behind — the same shape of loss the memberIds guard above
     * was written for, which is why the config is now forwarded whole
     * instead of re-listed. */
    const bodies = captureRequests()
    renderHook(
      () =>
        useConversationSource({
          findOrCreate: {
            kind: ConversationKindEnum.ONE_TO_ONE,
            projectId: PROJECT_ID,
            agentSlugs: ['adaeze'],
            sprintId: 'sprint-7',
          },
        }),
      { wrapper },
    )
    await waitFor(() => expect(bodies.length).toBeGreaterThan(0))
    expect(bodies[0]).toMatchObject({ sprint_id: 'sprint-7' })
  })

  it('should carry the task the caller asked about', async () => {
    const bodies = captureRequests()
    renderHook(
      () =>
        useConversationSource({
          findOrCreate: {
            kind: ConversationKindEnum.ONE_TO_ONE,
            projectId: PROJECT_ID,
            agentSlugs: ['adaeze'],
            taskId: 'task-3',
          },
        }),
      { wrapper },
    )
    await waitFor(() => expect(bodies.length).toBeGreaterThan(0))
    expect(bodies[0]).toMatchObject({ task_id: 'task-3' })
  })

  it('should ask for the ordinary thread when nothing is scoped', async () => {
    /* The other half of the guard: an unscoped caller must not pick up
     * a scope from anywhere, or every DM in the product turns into a
     * thread about whichever sprint was opened last. */
    const bodies = captureRequests()
    renderHook(
      () =>
        useConversationSource({
          findOrCreate: {
            kind: ConversationKindEnum.ONE_TO_ONE,
            projectId: PROJECT_ID,
            agentSlugs: ['adaeze'],
          },
        }),
      { wrapper },
    )
    await waitFor(() => expect(bodies.length).toBeGreaterThan(0))
    expect(bodies[0]).not.toHaveProperty('sprint_id')
    expect(bodies[0]).not.toHaveProperty('task_id')
  })
})
