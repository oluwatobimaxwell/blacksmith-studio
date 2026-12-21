import { useApiQuery } from '@blacksmith/api'
import type { UseQueryOptions } from '@tanstack/react-query'
import { useIsMadeChat } from '@/stores'
import { chatOwnerId, type ChatTarget } from './chat-target'

type Options<TData, TQueryKey extends readonly unknown[]> = Omit<UseQueryOptions<TData, Error, TData, TQueryKey>, 'enabled'> & {
  enabled?: boolean
}

/** A read of a chat's, asked only once the chat is made: a new one, before its first message, has nothing to read. */
export function useChatQuery<TData, TQueryKey extends readonly unknown[]>(
  target: ChatTarget,
  { enabled = true, ...options }: Options<TData, TQueryKey>,
) {
  const isMade = useIsMadeChat(chatOwnerId(target))
  return useApiQuery<TData, TData, TQueryKey>({ ...options, enabled: enabled && isMade })
}
