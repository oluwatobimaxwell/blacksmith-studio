import { describe, expect, it } from 'vitest'
import type { SentMessage } from '../utils/sent-message'
import { suggestionNow } from '../utils/suggestion-now'
import { type TimelineItem, type TurnBlock } from '../utils/timeline-types'

const suggestion: TurnBlock = { type: 'suggestion', id: 's', text: 'Add a test for the --shout flag' }
const prose: TurnBlock = { type: 'prose', id: 'p', text: 'Done.', isTyping: false }
const turn = (blocks: TurnBlock[]): TimelineItem => ({
  type: 'turn',
  id: `turn-${blocks.length}`,
  sourceId: 'r',
  speaker: 'teammate',
  status: 'replying',
  isLive: true,
  at: '',
  isLatest: true,
  blocks,
})
const message: TimelineItem = { type: 'message', id: 'm', message: {} as SentMessage, isWaiting: true }

describe('suggestionNow', () => {
  it('should offer the suggestion that ends the latest reply', () => {
    expect(suggestionNow([turn([prose, suggestion])])).toBe('Add a test for the --shout flag')
  })

  it('should offer nothing once something comes after it', () => {
    expect(suggestionNow([turn([suggestion, prose])])).toBe('')
    expect(suggestionNow([turn([prose, suggestion]), message])).toBe('')
  })

  it('should offer nothing when the reply suggested nothing', () => {
    expect(suggestionNow([turn([prose])])).toBe('')
    expect(suggestionNow([])).toBe('')
  })
})
