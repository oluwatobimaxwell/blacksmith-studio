import { beforeEach, describe, expect, it, vi } from 'vitest'
import { queryClient } from '@blacksmith/api'
import { studioActions } from '@/stores'
import { ticketChatLoader } from '../utils/ticket-chat-loader'

const params = { workspaceId: 'w', projectId: 'p', sprintId: 's', taskId: 't1' }

async function arrive(view?: string) {
  const response = (await ticketChatLoader({
    params: { ...params, view },
    request: new Request('http://x/'),
  } as never)) as Response
  return response.headers.get('Location')
}

async function landing(chats: { id: string }[], view?: string) {
  vi.spyOn(queryClient, 'fetchQuery').mockResolvedValue(chats)
  return arrive(view)
}

describe('ticketChatLoader', () => {
  beforeEach(() => vi.restoreAllMocks())

  it("should go to the reader's last chat that worked the ticket, open on the ticket", async () => {
    expect(await landing([{ id: 'c1' }, { id: 'c0' }])).toBe('/w/projects/p/studio/c1')
    expect(studioActions.get('c1')).toMatchObject({ page: 'tickets', ticket: 't1' })
  })

  it('should fold the conversation away so the ticket is read first', async () => {
    await landing([{ id: 'c3' }])
    expect(studioActions.get('c3').side).toBe('full')
  })

  it('should leave the chat as it was kept when it already had the ticket open', async () => {
    await landing([{ id: 'c4' }])
    studioActions.update('c4', { side: 'pane' })

    await landing([{ id: 'c4' }])

    expect(studioActions.get('c4')).toMatchObject({ page: 'tickets', ticket: 't1', side: 'pane' })
  })

  it('should open the tab the address names in that chat', async () => {
    await landing([{ id: 'c2' }], 'code')
    expect(studioActions.get('c2').page).toBe('code')
  })

  it('should not take a failed lookup for a ticket no chat worked, and find the chat when asked again', async () => {
    vi.spyOn(queryClient, 'fetchQuery')
      .mockRejectedValueOnce(new Error('503'))
      .mockResolvedValueOnce([{ id: 'c5' }])

    await expect(arrive()).rejects.toThrow('503')
    expect(await arrive()).toBe('/w/projects/p/studio/c5')
  })

  it('should start a new chat with the ticket in the box when none of theirs worked it', async () => {
    vi.spyOn(queryClient, 'fetchQuery').mockResolvedValueOnce([]).mockResolvedValueOnce({ id: 't1' })

    expect(await arrive()).toBe('/w/projects/p/new?start=t1')
  })

  it('should not open a blank chat when the ticket could not be read, and open it when asked again', async () => {
    vi.spyOn(queryClient, 'fetchQuery')
      .mockResolvedValueOnce([])
      .mockRejectedValueOnce(Object.assign(new Error('503'), { status: 503 }))
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce({ id: 't1' })

    await expect(arrive()).rejects.toThrow('503')
    expect(await arrive()).toBe('/w/projects/p/new?start=t1')
  })

  it.each([
    [404, 'Not Found'],
    [403, 'Forbidden'],
  ])('should answer %s for a ticket gone or not theirs, rather than open a chat for it', async (status, statusText) => {
    vi.spyOn(queryClient, 'fetchQuery')
      .mockResolvedValueOnce([])
      .mockRejectedValueOnce(Object.assign(new Error('no'), { status }))

    await expect(arrive()).rejects.toMatchObject({ status, statusText })
  })
})
