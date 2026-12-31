import type { TodoTask } from '@blacksmith/common'
import { todoProgress, todoTitle } from '../utils/todo-progress'
import { withTodoStep } from '../utils/todo-blocks'
import { isTodoOverComposer } from '../utils/todo-progress'

const task = (id: string, status: TodoTask['status'], activeForm = ''): TodoTask => ({
  id,
  subject: `Task ${id}`,
  activeForm,
  status,
})

describe('the agent task list', () => {
  it('should keep one list where it was first written, as it stands after its latest change', () => {
    const first = withTodoStep([], { type: 'todo', id: 'run:1', list: 1, tasks: [task('1', 'in_progress')] })
    const prose = [...first, { type: 'prose' as const, id: 'run:2', text: 'Hello', isTyping: false }]
    const next = withTodoStep(prose, { type: 'todo', id: 'run:3', list: 1, tasks: [task('1', 'completed')] })
    expect(next.map((block) => block.id)).toEqual(['run:1', 'run:2'])
    expect(next[0]).toMatchObject({ type: 'todo', tasks: [{ status: 'completed' }] })
  })

  it('should keep a new list, started once the last was done, as a block of its own', () => {
    const first = withTodoStep([], { type: 'todo', id: 'run:1', list: 1, tasks: [task('1', 'completed')] })
    const next = withTodoStep(first, { type: 'todo', id: 'run:2', list: 2, tasks: [task('2', 'pending')] })
    expect(next.map((block) => block.id)).toEqual(['run:1', 'run:2'])
  })

  it('should keep a list over the composer only while its turn is at work and some is left', () => {
    expect(isTodoOverComposer([task('1', 'pending')], true)).toBe(true)
    expect(isTodoOverComposer([task('1', 'completed')], true)).toBe(false)
    expect(isTodoOverComposer([], true)).toBe(false)
    expect(isTodoOverComposer([task('1', 'pending')], false)).toBe(false)
  })

  it('should say what is under way while the turn works, then how it went', () => {
    const tasks = [task('1', 'completed'), task('2', 'in_progress', 'Writing task 2'), task('3', 'pending')]
    expect(todoTitle(todoProgress(tasks), true)).toBe('Writing task 2')
    expect(todoTitle(todoProgress(tasks), false)).toBe('1 of 3 tasks done')
    expect(todoTitle(todoProgress([task('1', 'completed'), task('2', 'completed')]), false)).toBe(
      'Finished all 2 tasks',
    )
  })
})
