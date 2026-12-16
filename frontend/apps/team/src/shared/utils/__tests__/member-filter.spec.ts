import { describe, expect, it } from 'vitest'
import type { Actor, Task } from '@blacksmith/api'
import {
  filterTasksByMember,
  MEMBER_ANYONE,
  MEMBER_UNASSIGNED,
  memberLabel,
  memberOptionsOfTasks,
  memberUserId,
} from '../member-filter'

function actor(over: Partial<Actor>): Actor {
  return {
    id: '1',
    kind: 'user',
    name: 'Ada',
    initials: 'A',
    avatar_url: '',
    email: '',
    ...over,
  } as Actor
}

function task(id: string, assignee: Actor | null): Task {
  return { id, assignee } as unknown as Task
}

const ada = task('t1', actor({ id: '5', kind: 'user', name: 'Ada' }))
const bee = task('t2', actor({ id: '6', kind: 'user', name: 'Bee' }))
const agent = task('t3', actor({ id: 'adaeze', kind: 'agent', name: 'Adaeze' }))
const nobody = task('t4', null)
const ALL = [ada, bee, agent, nobody]

describe('filterTasksByMember', () => {
  it('should return every task for "Anyone"', () => {
    expect(filterTasksByMember(ALL, MEMBER_ANYONE)).toEqual(ALL)
  })

  it('should narrow to a specific human assignee', () => {
    expect(filterTasksByMember(ALL, 'user:5')).toEqual([ada])
  })

  it('should narrow to an agent assignee without colliding with a user', () => {
    expect(filterTasksByMember(ALL, 'agent:adaeze')).toEqual([agent])
  })

  it('should narrow to unassigned tasks', () => {
    expect(filterTasksByMember(ALL, MEMBER_UNASSIGNED)).toEqual([nobody])
  })

  it('should return nothing for an assignee with no tasks', () => {
    expect(filterTasksByMember(ALL, 'user:999')).toEqual([])
  })
})

describe('memberOptionsOfTasks', () => {
  it('should offer whoever holds the tasks once, you first and named so, then by name', () => {
    const options = memberOptionsOfTasks([bee, ada, agent, nobody, ada], 5)

    expect(options.map((option) => option.name)).toEqual(['You', 'Adaeze', 'Bee'])
  })
})

describe('memberUserId and memberLabel', () => {
  it('should name the person picked by their user id, and none for anyone, unassigned or an agent', () => {
    expect(memberUserId('user:5')).toBe(5)
    expect([memberUserId(MEMBER_ANYONE), memberUserId(MEMBER_UNASSIGNED), memberUserId('agent:adaeze')]).toEqual([
      null,
      null,
      null,
    ])
  })

  it('should show who is picked', () => {
    const options = memberOptionsOfTasks(ALL, 5)

    expect([
      memberLabel('user:5', options),
      memberLabel(MEMBER_ANYONE, options),
      memberLabel(MEMBER_UNASSIGNED, options),
    ]).toEqual(['You', 'Anyone', 'Unassigned'])
  })
})
