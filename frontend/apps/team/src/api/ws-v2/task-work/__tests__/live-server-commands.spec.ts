import { describe, expect, it } from 'vitest'
import type { ServerCommand } from '@blacksmith/api'
import type { ChannelMessage } from '@blacksmith/common/realtime'
import type { ServerCommandEvent } from '../types'
import { liveServerCommands } from '../utils/live-server-commands'

const command = (id: string, state: string): ServerCommand =>
  ({ id, command: 'docker compose ps', state, output: '', exit_code: null, error: '' }) as ServerCommand

const sent = (each: ServerCommand): ChannelMessage<ServerCommandEvent> => ({
  channel: 'project:p1',
  event: 'server_command',
  sender: null,
  data: { action: 'changed', session_id: 's1', command: each },
})

const states = (listed: readonly ServerCommand[]) => listed.map((each) => [each.id, each.state])

describe('liveServerCommands', () => {
  it('should put a command the chat just asked for first', () => {
    expect(states(liveServerCommands([command('a', 'declined')], [sent(command('b', 'waiting'))]))).toEqual([
      ['b', 'waiting'],
      ['a', 'declined'],
    ])
  })

  it('should move a listed command on as the socket says', () => {
    const live = liveServerCommands(
      [command('b', 'waiting')],
      [sent(command('b', 'running')), sent(command('b', 'succeeded'))],
    )

    expect(states(live)).toEqual([['b', 'succeeded']])
  })

  it('should keep the page copy when it is further along than an older message', () => {
    expect(states(liveServerCommands([command('b', 'succeeded')], [sent(command('b', 'running'))]))).toEqual([
      ['b', 'succeeded'],
    ])
  })
})
