import type { ReactNode } from 'react'
import { describe, expect, it } from 'vitest'
import { http, HttpResponse } from 'msw'
import { renderHook, TestProviders, waitFor } from '@blacksmith/test-utils'
import { ConversationKindEnum, type Conversation, type Participant } from '@blacksmith/api'
import { CONVERSATION_ID, PROJECT_ID, buildConversation } from '@/__tests__/mocks/fixtures'
import { patchMockState } from '@/__tests__/mocks/state'
import { server } from '@/__tests__/mocks/server'
import { useFindOrCreateConversation } from '@/api/hooks/ai'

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

function memberConfig(over: Partial<Parameters<typeof useFindOrCreateConversation>[0]> = {}) {
  return {
    kind: ConversationKindEnum.ONE_TO_ONE,
    projectId: PROJECT_ID,
    agentSlugs: [],
    memberIds: [String(TARGET_ID)],
    ...over,
  }
}

describe('useFindOrCreateConversation (member mode)', () => {
  it('should reuse the DM the backend returns for the target member', async () => {
    patchMockState({
      conversations: [dm('dm-with-target', [participant('a', SELF_ID), participant('b', TARGET_ID)])],
    })
    const { result } = renderHook(() => useFindOrCreateConversation(memberConfig()), { wrapper })
    await waitFor(() => expect(result.current.conversationId).toBe('dm-with-target'))
  })

  it('should surface the id of a freshly created DM', async () => {
    patchMockState({ conversations: [] })
    const { result } = renderHook(() => useFindOrCreateConversation(memberConfig()), { wrapper })
    await waitFor(() => expect(result.current.conversationId).toBe(CONVERSATION_ID))
  })

  it('should post kind + project + agents + members to the endpoint', async () => {
    patchMockState({ conversations: [] })
    let body: Record<string, unknown> | null = null
    server.use(
      http.post(`${API}/api/ai/conversations/get-or-create/`, async ({ request }) => {
        body = (await request.json()) as Record<string, unknown>
        const convo = buildConversation({
          id: CONVERSATION_ID,
          kind: ConversationKindEnum.ONE_TO_ONE,
        })
        patchMockState({ conversations: [convo] })
        return HttpResponse.json(convo, { status: 201 })
      }),
    )
    const { result } = renderHook(() => useFindOrCreateConversation(memberConfig()), { wrapper })
    await waitFor(() => expect(result.current.conversationId).toBe(CONVERSATION_ID))
    expect(body).toMatchObject({
      kind: ConversationKindEnum.ONE_TO_ONE,
      agent_slugs: [],
      extra_user_ids: [String(TARGET_ID)],
      project_id: PROJECT_ID,
    })
  })

  it('should stay idle with no agent and no member counterpart', async () => {
    const { result } = renderHook(() => useFindOrCreateConversation(memberConfig({ memberIds: [] })), { wrapper })
    await new Promise((r) => setTimeout(r, 50))
    expect(result.current.conversationId).toBeNull()
  })
})

describe('useFindOrCreateConversation · scope', () => {
  function capture() {
    const bodies: Record<string, unknown>[] = []
    server.use(
      http.post(`${API}/api/ai/conversations/get-or-create/`, async ({ request }) => {
        bodies.push((await request.json()) as Record<string, unknown>)
        return HttpResponse.json(dm(CONVERSATION_ID, []))
      }),
    )
    return bodies
  }

  it('should ask for the thread about one sprint', async () => {
    /* What was said about sprint 3 must not turn up on sprint 4, and
     * the scope is the only thing separating them — same kind, same
     * project, same two participants. */
    const bodies = capture()
    renderHook(
      () =>
        useFindOrCreateConversation({
          kind: ConversationKindEnum.ONE_TO_ONE,
          projectId: PROJECT_ID,
          agentSlugs: ['adaeze'],
          sprintId: 'sprint-7',
        }),
      { wrapper },
    )
    await waitFor(() => expect(bodies.length).toBeGreaterThan(0))
    expect(bodies[0]).toMatchObject({ sprint_id: 'sprint-7' })
  })

  it('should ask for the thread about one task', async () => {
    const bodies = capture()
    renderHook(
      () =>
        useFindOrCreateConversation({
          kind: ConversationKindEnum.ONE_TO_ONE,
          projectId: PROJECT_ID,
          agentSlugs: ['adaeze'],
          taskId: 'task-3',
        }),
      { wrapper },
    )
    await waitFor(() => expect(bodies.length).toBeGreaterThan(0))
    expect(bodies[0]).toMatchObject({ task_id: 'task-3' })
  })

  it('should send no scope at all for the ordinary DM', async () => {
    /* An empty string is not "no scope" to the backend — it would be a
     * lookup for a thread about nothing, which is a different query. */
    const bodies = capture()
    renderHook(
      () =>
        useFindOrCreateConversation({
          kind: ConversationKindEnum.ONE_TO_ONE,
          projectId: PROJECT_ID,
          agentSlugs: ['adaeze'],
        }),
      { wrapper },
    )
    await waitFor(() => expect(bodies.length).toBeGreaterThan(0))
    expect(bodies[0]).not.toHaveProperty('sprint_id')
    expect(bodies[0]).not.toHaveProperty('task_id')
  })

  it('should not share one cached answer between two sprints', async () => {
    /* The scope is part of the query key, not just the body. Without
     * that the second sprint page reads the first sprint's thread out
     * of the cache and never asks. */
    const bodies = capture()
    const { rerender } = renderHook(
      ({ sprintId }: { sprintId: string }) =>
        useFindOrCreateConversation({
          kind: ConversationKindEnum.ONE_TO_ONE,
          projectId: PROJECT_ID,
          agentSlugs: ['adaeze'],
          sprintId,
        }),
      { wrapper, initialProps: { sprintId: 'sprint-7' } },
    )
    await waitFor(() => expect(bodies.length).toBe(1))
    rerender({ sprintId: 'sprint-8' })
    await waitFor(() => expect(bodies.length).toBe(2))
    expect(bodies[1]).toMatchObject({ sprint_id: 'sprint-8' })
  })
})
