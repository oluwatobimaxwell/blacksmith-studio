import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { renderHook } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { tasksBranchEntriesRetrieveQueryKey, tasksPrFilesListQueryKey } from '@blacksmith/api'
import type { ChannelMessage } from '@blacksmith/common/realtime'
import type { TaskLiveEvent } from '@/api/ws-v2'
import { useCodeFromMachine } from '../hooks/use-code-from-machine'
import { taskTarget } from '@/api/hooks/chat'

const live = vi.hoisted(() => ({ messages: [] as ChannelMessage<TaskLiveEvent>[] }))
vi.mock('@/api/ws-v2', async (original) => ({
  ...(await original<typeof import('@/api/ws-v2')>()),
  useTaskLiveMessages: () => live.messages,
}))

const said = (data: TaskLiveEvent) =>
  ({ channel: 'p', event: 'task_live', data, sender: null }) as ChannelMessage<TaskLiveEvent>

function watch() {
  const client = new QueryClient()
  const invalidate = vi.spyOn(client, 'invalidateQueries')
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
  const hook = renderHook(() => useCodeFromMachine('p1', taskTarget('t1')), { wrapper })
  return { ...hook, invalidate }
}

describe('useCodeFromMachine', () => {
  it('should read nothing again before the sandbox is read', () => {
    live.messages = [said({ action: 'qa', task_id: 't1' })]

    expect(watch().invalidate).not.toHaveBeenCalled()
  })

  it('should read the files and the change again each time the sandbox is', () => {
    live.messages = []
    const { invalidate, rerender } = watch()

    live.messages = [said({ action: 'machine_code', task_id: 't1' })]
    rerender()

    expect(invalidate).toHaveBeenCalledWith({ queryKey: tasksBranchEntriesRetrieveQueryKey({ path: { id: 't1' } }) })
    expect(invalidate).toHaveBeenCalledWith({ queryKey: tasksPrFilesListQueryKey({ path: { id: 't1' } }) })
  })

  it("should leave another ticket's sandbox alone", () => {
    live.messages = [said({ action: 'machine_code', task_id: 'other' })]

    expect(watch().invalidate).not.toHaveBeenCalled()
  })
})
