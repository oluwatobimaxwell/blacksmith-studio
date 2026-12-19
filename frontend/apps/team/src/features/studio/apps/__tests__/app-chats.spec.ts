import { describe, expect, it } from 'vitest'
import { appCardRefOf, appCardsMessage, pickedCardOf, type ComposerAppCard } from '../utils/app-card'
import { appMessageOf, chatCallOf, draftWithMessage } from '../utils/app-message'
import { appToolCallOf } from '../utils/app-tool-call'

const offered: ComposerAppCard = {
  card: { kind: 'milestone', label: 'Milestone', icon: 'flag', url: 'https://r.apps.test/1.0.0/pick.html' },
  api: { installationId: 'i1', studioApi: '2026-12' },
  appName: 'Roadmap',
}

describe('app messages', () => {
  it('should take the text parts of a message, and refuse one with none', () => {
    const said = {
      role: 'user',
      content: [{ type: 'text', text: 'Plan Q2' }, { type: 'image' }, { type: 'text', text: 'by June' }],
    }

    expect(appMessageOf(said)).toBe('Plan Q2\n\nby June')
    expect(appMessageOf({ content: [{ type: 'image' }] })).toBeNull()
    expect(appMessageOf({ content: [{ type: 'text', text: 'x'.repeat(8001) }] })).toBeNull()
  })

  it('should put the message after what the person wrote', () => {
    expect(draftWithMessage('Look at this. ', 'Plan Q2')).toBe('Look at this.\n\nPlan Q2')
    expect(draftWithMessage('', 'Plan Q2')).toBe('Plan Q2')
  })

  it('should name a plain chat apart from code chats', () => {
    expect([chatCallOf('chat'), chatCallOf('session'), chatCallOf('task')]).toEqual(['chat', 'session', 'session'])
  })
})

describe('app tool calls', () => {
  it('should read the tool and its arguments, with none given as empty', () => {
    expect(appToolCallOf({ name: 'move_plan', arguments: { to: 'Q2' } })).toEqual({
      name: 'move_plan',
      arguments: { to: 'Q2' },
    })
    expect(appToolCallOf({ name: 'list_plans', arguments: [1] })).toEqual({ name: 'list_plans', arguments: {} })
    expect(appToolCallOf({ arguments: {} })).toBeNull()
  })
})

describe('app cards', () => {
  it('should take a picked card with a title and text, trimmed', () => {
    expect(pickedCardOf({ title: ' Q2 launch ', text: 'Ship by June.' })).toEqual({
      title: 'Q2 launch',
      text: 'Ship by June.',
    })
    expect(pickedCardOf({ title: 'Q2 launch' })).toBeNull()
    expect(pickedCardOf({ title: '', text: 'x' })).toBeNull()
  })

  it('should fold the picked cards into the message, named by their app', () => {
    const card = appCardRefOf(offered, { title: 'Q2 launch', text: 'Ship by June.' })

    expect(appCardsMessage([card], 'Plan this')).toBe(
      'Plan this\n\nFrom Roadmap, Milestone "Q2 launch":\nShip by June.',
    )
    expect(appCardsMessage([], 'Plan this')).toBe('Plan this')
  })
})
