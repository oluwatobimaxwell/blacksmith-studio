import { describe, expect, it } from 'vitest'
import { taskBriefInMessage } from '../utils/task-brief'

const BRIEF = [
  'Work on S1-003: Upgrade tinypool in frontend/package-lock.json\nTicket t-3 on sprint s-1',
  'Upgrade tinypool from 1.1.1 to 2.1.2 or later.\n\nWhere: frontend/package-lock.json',
  'Run the tests for what you change, then open a pull request.',
  'Keep the lockfile otherwise as it is.',
].join('\n\n')

describe('taskBriefInMessage', () => {
  it('should read back the ticket a message hands on, and the words added after it', () => {
    const { brief, text } = taskBriefInMessage(BRIEF)

    expect(brief).toEqual({
      code: 'S1-003',
      title: 'Upgrade tinypool in frontend/package-lock.json',
      taskId: 't-3',
      sprintId: 's-1',
      description: 'Upgrade tinypool from 1.1.1 to 2.1.2 or later.\n\nWhere: frontend/package-lock.json',
    })
    expect(text).toBe('Keep the lockfile otherwise as it is.')
  })

  it('should read a brief written before tickets carried their ids, with no way to open it', () => {
    const { brief } = taskBriefInMessage(BRIEF.replace('\nTicket t-3 on sprint s-1', ''))

    expect(brief?.title).toBe('Upgrade tinypool in frontend/package-lock.json')
    expect(brief?.taskId).toBe('')
    expect(brief?.description).toContain('Upgrade tinypool from 1.1.1')
  })

  it('should leave a message that hands on no ticket as it is', () => {
    expect(taskBriefInMessage('Work on the logout button')).toEqual({ brief: null, text: 'Work on the logout button' })
  })
})
