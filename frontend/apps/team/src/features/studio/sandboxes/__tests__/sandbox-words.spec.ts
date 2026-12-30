import { describe, expect, it } from 'vitest'
import type { Teammate } from '@blacksmith/api'
import { agentName, lockedWords, machinesInUse, noSandboxWords, sandboxLine, sandboxTitle } from '../utils'
import { sandbox } from './sandbox-fixture'

describe('sandbox words', () => {
  it('should title a ticket by its code and title, and the project’s own by its work', () => {
    expect(sandboxTitle(sandbox({ holder_kind: 'ticket', holder_code: 'CST-4', holder_title: 'Export' }))).toBe(
      'CST-4 Export',
    )
    expect(sandboxTitle(sandbox({ holder_kind: 'project', busy_with: 'scan' }))).toBe('Running a security scan')
  })

  it('should say whose it is and who works in it', () => {
    expect(sandboxLine(sandbox({ is_busy: true, agent_slug: 'maya' }), 'Maya')).toMatch(/^Ada · Maya is working/)
    expect(sandboxLine(sandbox(), null)).toMatch(/^Ada · Idle · used /)
    expect(sandboxLine(sandbox({ state: 'pending' }), null)).toBe('Ada · Starting')
  })

  it('should count the workspace’s machines against its limit', () => {
    expect(machinesInUse(3, 4)).toBe('3 of 4 machines in use across this workspace')
    expect(machinesInUse(1, null)).toBe('1 machine in use across this workspace')
  })

  it('should name an agent from its slug', () => {
    const team = [{ kind: 'agent', id: 'agent:maya', name: 'Maya' }] as Teammate[]
    expect(agentName(team, 'maya')).toBe('Maya')
    expect(agentName(team, 'ravi')).toBe('The agent')
    expect(agentName(team, '')).toBeNull()
  })

  it('should say why there is none to free', () => {
    expect(noSandboxWords('project', 2).description).toMatch(/^The 2 machines in use belong to projects you can't open/)
    expect(noSandboxWords('project', 0).description).toMatch(/not waiting for room/)
    expect(noSandboxWords('others', 3).title).toBe('No other project has a sandbox running')
  })

  it('should name the project when the list spans several', () => {
    expect(sandboxLine(sandbox(), null, true)).toMatch(/^CST UI Kit · Ada · Idle/)
  })
  it('should say a scan frees itself, and someone else’s chat is not yours', () => {
    expect(lockedWords(sandbox({ is_busy: true, busy_with: 'scan', holder_kind: 'project' }))).toBe('Frees itself')
    expect(lockedWords(sandbox({ can_free: false }))).toBe('Not yours')
  })
})
