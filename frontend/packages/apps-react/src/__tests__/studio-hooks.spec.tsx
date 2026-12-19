import type {
  AppTicket,
  CallArgs,
  CreateTicketData,
  PaginatedAppTicketList,
  StudioCalls,
  StudioError,
} from '@blacksmith/apps-sdk/api'
import { QueryClient, QueryClientProvider, type UseMutationResult, type UseQueryResult } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { StudioHooksOf } from '../hooks/studio-hooks'
import type { StudioHooks } from '../hooks/studio-hooks-types'

const PAGE = { count: 1, next: null, previous: null, results: [{ id: 't1' }] }

function setUp() {
  const calls = {
    getTickets: vi.fn(async () => PAGE),
    updateTicket: vi.fn(async (args: { id: string }) => ({ id: args.id })),
  } as unknown as StudioCalls
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
  return { calls, hooks: StudioHooksOf.of(calls), wrapper }
}

describe('StudioHooksOf', () => {
  it('should read with the call and its arguments', async () => {
    const { calls, hooks, wrapper } = setUp()

    const { result } = renderHook(() => hooks.useGetTickets({ status: 'todo' }), { wrapper })

    await waitFor(() => expect(result.current.data).toEqual(PAGE))
    expect(calls.getTickets).toHaveBeenCalledWith({ status: 'todo' })
  })

  it("should read its resource's answers again after a change", async () => {
    const { calls, hooks, wrapper } = setUp()
    const { result } = renderHook(() => ({ list: hooks.useGetTickets(), update: hooks.useUpdateTicket() }), {
      wrapper,
    })
    await waitFor(() => expect(result.current.list.isSuccess).toBe(true))

    await act(() => result.current.update.mutateAsync({ id: 't1', title: 'New' }))

    expect(calls.updateTicket).toHaveBeenCalledWith({ id: 't1', title: 'New' })
    await waitFor(() => expect(calls.getTickets).toHaveBeenCalledTimes(2))
  })

  it('should type each hook by its call', () => {
    expectTypeOf<ReturnType<StudioHooks['useGetTickets']>>().toEqualTypeOf<
      UseQueryResult<PaginatedAppTicketList, StudioError>
    >()
    expectTypeOf<Parameters<StudioHooks['useGetTicket']>[0]>().toEqualTypeOf<{ id: string }>()
    expectTypeOf<ReturnType<StudioHooks['useCreateTicket']>>().toEqualTypeOf<
      UseMutationResult<AppTicket, StudioError, CallArgs<CreateTicketData>>
    >()
    // @ts-expect-error a ticket's status is one Studio knows
    expectTypeOf<StudioHooks['useGetTickets']>().toBeCallableWith({ status: 'someday' })
  })
})
