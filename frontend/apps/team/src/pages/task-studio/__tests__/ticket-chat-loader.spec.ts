import { beforeEach, describe, expect, it, vi } from 'vitest'
import { queryClient } from '@blacksmith/api'
import { studioActions } from '@/stores'
import { ticketChatLoader } from '../utils/ticket-chat-loader'

const params = { workspaceId: 'w', projectId: 'p', sprintId: 's', taskId: 't1' }

async function landing(chats: { id: string }[], view?: string) {
  vi.spyOn(queryClient, 'fetchQuery').mockResolvedValue(chats)
  const response = (await ticketChatLoader({
    params: { ...params, view },
    request: new Request('http://x/'),
  } as never)) as Response
  return response.headers.get('Location')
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

  it('should start a new chat with the ticket in the box when none of theirs worked it', async () => {
    expect(await landing([])).toBe('/w/projects/p/new?start=t1')
  })
})
