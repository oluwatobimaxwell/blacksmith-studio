import { describe, expect, it } from 'vitest'
import { QueryClient } from '@tanstack/react-query'
import type { Task } from '@blacksmith/api'
import { tasksListQueryKeyPrefix } from '../use-tasks-list'
import { listedTask } from '../utils/listed-task'

const listed = (id: string) => ({ id, code: id.toUpperCase() }) as Task

describe('listedTask', () => {
  it('should find the ticket in any list already read, with no tickets either side yet', () => {
    const client = new QueryClient()
    client.setQueryData([{ ...tasksListQueryKeyPrefix()[0], query: { sprint_id: 's1' } }], {
      results: [listed('t1'), listed('t2')],
    })

    expect(listedTask(client, 't2')).toEqual({ ...listed('t2'), neighbours: { previous: null, next: null } })
  })

  it('should have nothing for a ticket no list holds', () => {
    expect(listedTask(new QueryClient(), 't9')).toBeUndefined()
  })
})
