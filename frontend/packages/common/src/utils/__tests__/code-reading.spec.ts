import { describe, expect, it } from 'vitest'
import type { ContentBlock, ConversationMessage } from '@blacksmith/ui-kit'
import { codeReadingStep } from '../code-reading'
import { hasUserVisibleContent } from '../conversation'

const call = (name: string, input: Record<string, unknown>): ContentBlock => ({
  type: 'tool_use',
  id: 't-1',
  name,
  input,
})

describe('codeReadingStep', () => {
  it('should say what the teammate read and where', () => {
    expect(codeReadingStep(call('read_file', { path: 'src/app.ts' }))).toEqual({
      action: 'Read',
      target: 'src/app.ts',
      kind: 'file',
    })
    expect(codeReadingStep(call('grep_files', { pattern: 'useAuth' }))).toEqual({
      action: 'Searched for',
      target: 'useAuth',
      kind: 'search',
    })
  })

  it('should call a folder named by no path the whole project', () => {
    expect(codeReadingStep(call('view_tree', {}))?.target).toBe('the project')
  })

  it('should leave any other tool call alone', () => {
    expect(codeReadingStep(call('add_task', { title: 'x' }))).toBeNull()
  })
})

describe('hasUserVisibleContent', () => {
  it('should keep a turn that only reads the code in the thread', () => {
    const turn: ConversationMessage = {
      id: 'm-1',
      senderId: 'agent:mei',
      createdAt: '2026-12-02T10:00:00Z',
      contentBlocks: [call('read_file', { path: 'a.ts' })],
    }
    expect(hasUserVisibleContent(turn)).toBe(true)
  })
})
