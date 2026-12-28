import { beforeEach, describe, expect, it, vi } from 'vitest'
import { queryClient } from '@blacksmith/api'
import { ticketAddressLoader } from '../utils/ticket-address-loader'

async function arrive(project: unknown) {
  vi.spyOn(queryClient, 'fetchQuery').mockResolvedValue(project)
  const response = (await ticketAddressLoader({
    params: { workspaceId: 'w', projectId: 'p', sprintId: 's', taskId: 't1' },
    request: new Request('http://x/'),
  } as never)) as Response
  return response.headers.get('Location')
}

describe('ticketAddressLoader', () => {
  beforeEach(() => vi.restoreAllMocks())

  it("should open the ticket's drawer over a Flow project's board", async () => {
    expect(await arrive({ id: 'p', is_flow: true })).toBe('/w/projects/p/board?ticket=t1')
  })

  it("should open the ticket's drawer over its sprint on a project on sprints", async () => {
    expect(await arrive({ id: 'p', is_flow: false })).toBe('/w/projects/p/sprints/s?ticket=t1')
  })

  it('should answer 404 for a project gone or not theirs', async () => {
    vi.spyOn(queryClient, 'fetchQuery').mockRejectedValue(Object.assign(new Error('no'), { status: 404 }))
    await expect(
      ticketAddressLoader({ params: { projectId: 'p', taskId: 't1' }, request: new Request('http://x/') } as never),
    ).rejects.toMatchObject({ status: 404 })
  })
})
