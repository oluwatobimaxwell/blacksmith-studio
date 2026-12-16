import { describe, expect, it, vi } from 'vitest'
import type { AgentProposal, TaskMessage } from '@blacksmith/api'
import { artifactsWork } from '../../artifacts/utils/artifacts-work'
import { chatLogs } from '../../infrastructures/utils/chat-logs'
import { infrastructuresWork } from '../../infrastructures/utils/infrastructures-work'
import { securityActions } from '../../security/utils/security-actions'
import { securityWork } from '../../security/utils/security-work'
import type { TimelineItem } from '../../conversation/utils/timeline-types'

const proposal = (fields: Partial<AgentProposal>) =>
  ({
    id: 'p-1',
    title: 'Set LOG_LEVEL',
    changes: [],
    state: 'applied',
    why: '',
    result: '',
    run_id: null,
    deployment_id: null,
    created_at: '',
    decided_at: null,
    ...fields,
  }) as AgentProposal

describe('artifactsWork', () => {
  it('should list what the teammate wrote, then what was handed in, each opening by its key', () => {
    const open = vi.fn()
    const area = artifactsWork(
      [{ doc: { title: 'Booking rules', to: '/d/1' }, key: 'doc:1' }],
      [{ doc: { title: 'README', path: 'README.md' }, key: 'code:README.md' }],
      open,
    )

    expect(area.summary).toBe('2 artifacts')
    expect(area.items.map((item) => [item.label, item.meta])).toEqual([
      ['Booking rules', 'Written'],
      ['README', 'Added'],
    ])
    area.items[1]?.open?.()
    expect(open).toHaveBeenCalledWith('code:README.md')
  })
})

describe('infrastructuresWork', () => {
  it('should list the changes the agent proposed with how each stands, opening at the environment one names', () => {
    const open = vi.fn()
    const area = infrastructuresWork(
      [proposal({ changes: [{ kind: 'set_variable', environment: 'env-1' }] })],
      [],
      open,
    )

    expect(area.items[0]).toMatchObject({ label: 'Set LOG_LEVEL', meta: 'Done' })
    area.items[0]?.open?.()
    expect(open).toHaveBeenCalledWith('env-1')
  })

  it('should list the log lines handed to the chat, the latest first', () => {
    const block = (range: string) =>
      [
        'Log lines · Build log · deploy of main on Staging · ' + range + ' · deployment d-1',
        '```log',
        '1 ok',
        '```',
      ].join('\n')
    const messages = [{ body: block('lines 1–2') }, { body: block('lines 9–12') }] as TaskMessage[]

    const area = infrastructuresWork([], chatLogs(messages), null)

    expect(area.items.map((item) => [item.label, item.meta])).toEqual([
      ['Build log', 'lines 9–12'],
      ['Build log', 'lines 1–2'],
    ])
    expect(area.items[0]?.open).toBeUndefined()
  })
})

describe('securityWork', () => {
  it('should list the threats handed in, marking those gone, then what the agent did, opening a mute among the muted', () => {
    const open = vi.fn()
    const items = [
      {
        type: 'turn',
        blocks: [
          {
            type: 'work',
            steps: [{ id: 'r:1', security: { tool: 'mute_security_findings', findingIds: ['f-1', 'f-2'] } }],
          },
        ],
      },
    ] as unknown as TimelineItem[]
    const threat = {
      key: 'g-1',
      title: 'Old lodash',
      severity: 'High',
      color: 'danger',
      where: 'package-lock.json',
      findingIds: ['f-9'],
    }

    const area = securityWork(
      [
        { threat, isOpen: true },
        { threat: { ...threat, key: 'g-2', title: 'Old axios' }, isOpen: false },
      ],
      securityActions(items),
      open,
    )

    expect(area.summary).toBe('2 threats · 1 action')
    expect(area.items.map((item) => [item.label, item.meta])).toEqual([
      ['Old lodash', 'High'],
      ['Old axios', 'Fixed or muted'],
      ['Muted 2 findings', undefined],
    ])
    expect(area.items[1]?.open).toBeUndefined()
    area.items[2]?.open?.()
    expect(open).toHaveBeenCalledWith('f-1', 'muted')
  })
})
