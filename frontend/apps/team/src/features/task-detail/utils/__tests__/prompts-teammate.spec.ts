import { describe, expect, it } from 'vitest'
import { promptsTeammate } from '../prompts-teammate'

describe('promptsTeammate', () => {
  it('should offer a teammate for an open ticket nobody is writing, where the project allows them', () => {
    expect(promptsTeammate({ assignee_agent_slug: '', status: 'todo' } as never, true, false)).toBe(true)
  })

  it('should offer none once someone is on it, once it is closed, in an archived sprint, or where teammates are off', () => {
    expect(promptsTeammate({ assignee_agent_slug: 'maya', status: 'todo' } as never, true, false)).toBe(false)
    expect(promptsTeammate({ assignee_agent_slug: '', status: 'done' } as never, true, false)).toBe(false)
    expect(promptsTeammate({ assignee_agent_slug: '', status: 'todo' } as never, true, true)).toBe(false)
    expect(promptsTeammate({ assignee_agent_slug: '', status: 'todo' } as never, false, false)).toBe(false)
  })
})
