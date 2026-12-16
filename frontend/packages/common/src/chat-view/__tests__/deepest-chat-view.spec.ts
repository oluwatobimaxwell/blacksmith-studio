import { describe, expect, it } from 'vitest'
import type { UIMatch } from 'react-router-dom'
import { infrastructuresChatView } from '../../infrastructures/utils/infrastructures-chat-view'
import { deepestChatView } from '../deepest-chat-view'

const match = (handle: unknown, params: Record<string, string> = {}) =>
  ({ id: 'r', pathname: '/', params, data: undefined, handle }) as UIMatch

describe('deepestChatView', () => {
  it('should read the page from the deepest route that names one', () => {
    const matches = [
      match(infrastructuresChatView('overview'), { environmentId: 'e1' }),
      match(infrastructuresChatView('variables'), { environmentId: 'e1' }),
      match({ hideRail: true }),
    ]

    expect(deepestChatView(matches)).toEqual({ kind: 'infrastructures', environment: 'e1', page: 'variables' })
  })

  it('should name the server whose page is open', () => {
    expect(
      deepestChatView([match(infrastructuresChatView('servers'), { environmentId: 'e1', serverId: 's1' })]),
    ).toEqual({
      kind: 'infrastructures',
      environment: 'e1',
      page: 'servers',
      server: 's1',
    })
  })

  it('should say nothing where no route names a page', () => {
    expect(deepestChatView([match(undefined), match({ hideRail: true })])).toBeUndefined()
  })
})
