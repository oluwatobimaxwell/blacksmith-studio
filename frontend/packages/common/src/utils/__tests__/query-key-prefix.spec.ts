import { QueryClient } from '@tanstack/react-query'
import { describe, expect, it } from 'vitest'
import { notificationsCountsRetrieveQueryKey } from '@blacksmith/api'
import { queryKeyPrefix } from '../query-key-prefix'

describe('queryKeyPrefix', () => {
  it('should match the endpoint whatever query each was read with', () => {
    const queryClient = new QueryClient()
    for (const project_id of ['p1', 'p2'])
      queryClient.setQueryData(notificationsCountsRetrieveQueryKey({ query: { project_id } }), {})

    const prefix = queryKeyPrefix(notificationsCountsRetrieveQueryKey({ query: { project_id: 'p1' } }))

    expect(queryClient.getQueryCache().findAll({ queryKey: prefix })).toHaveLength(2)
  })
})
