// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { act, renderHook, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { useApiMutation } from '../use-api-mutation'

function wrapper({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>
}

describe('useApiMutation', () => {
  it('should keep mutate the same function while the mutation runs and answers', async () => {
    const { result } = renderHook(() => useApiMutation({ mutationFn: async (n: number) => n * 2 }), { wrapper })
    const first = result.current.mutate

    act(() => result.current.mutate(2))
    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    expect(result.current.mutate).toBe(first)
  })
})
