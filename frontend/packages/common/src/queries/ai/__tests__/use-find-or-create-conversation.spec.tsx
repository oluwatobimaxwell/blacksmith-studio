import { describe, expect, it, vi } from 'vitest'
import type { ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@blacksmith/test-utils'

const getOrCreate = vi.fn(async (_options: unknown) => ({ data: { id: 'c1' }, response: { status: 200 } }))
vi.mock('@blacksmith/api/generated', async (actual) => ({
  ...(await actual<typeof import('@blacksmith/api/generated')>()),
  aiConversationsGetOrCreateCreate: (options: unknown) => getOrCreate(options),
}))

const { useFindOrCreateConversation } = await import('../use-find-or-create-conversation')

function wrapper({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      {children}
    </QueryClientProvider>
  )
}

describe('useFindOrCreateConversation', () => {
  it('should open a hiring thread on a workspace with no job yet, for a job being set up', async () => {
    const { result } = renderHook(
      () =>
        useFindOrCreateConversation({
          kind: 'hiring',
          projectId: undefined,
          organizationId: 'w1',
          agentSlugs: ['claire'],
        }),
      { wrapper },
    )

    await waitFor(() => expect(result.current.conversationId).toBe('c1'))
    expect(getOrCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        body: expect.not.objectContaining({ job_id: expect.anything() }),
      }),
    )
    expect(getOrCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        body: expect.objectContaining({ kind: 'hiring', organization_id: 'w1' }),
      }),
    )
  })
})
