import { describe, expect, it } from 'vitest'
import type { FlowDraft, Task } from '@blacksmith/api'
import { flowTrack } from '../flow-track'

const ticket = (over: Partial<Task>) =>
  ({
    status: 'backlog',
    blocked_reason: '',
    github_pr_number: null,
    github_pr_url: '',
    github_branch: '',
    github_branch_url: null,
    latest_review_result: null,
    completed_at: null,
    ...over,
  }) as Task

const draft = (over: Partial<FlowDraft>) =>
  ({ part: 'intent', stage: 'plan', text: 'Why', approved_at: null, approved_by_name: '', ...over }) as FlowDraft

const states = (task: Task) => flowTrack(task, []).map((step) => `${step.key}:${step.state}`)

describe('flowTrack', () => {
  it('should mark the stages behind the ticket done, its own current and the rest to come', () => {
    expect(states(ticket({ status: 'specs' }))).toEqual([
      'backlog:done',
      'plan:done',
      'specs:active',
      'build:todo',
      'review:todo',
      'test:todo',
      'deploy:todo',
      'done:todo',
    ])
  })

  it('should say what each written part is waiting for, and who approved it', () => {
    const [backlog, plan, specs] = flowTrack(ticket({ status: 'specs' }), [
      draft({ approved_at: '2026-12-20T10:00:00Z', approved_by_name: 'Tobi' }),
      draft({ part: 'spec', stage: 'specs' }),
    ])

    expect(backlog?.value).toBe('Taken in')
    expect(plan?.value).toBe('Intent approved by Tobi')
    expect(specs?.value).toBe('Spec waiting for approval')
  })

  it('should call a part not written yet before the ticket reaches its stage, though the description is there', () => {
    const specs = flowTrack(ticket({ status: 'backlog' }), [draft({ part: 'spec', stage: 'specs' })])[2]

    expect([specs?.value, specs?.placeholder]).toEqual([null, 'Spec not written yet'])
  })

  it('should say a ticket waits to be merged only once it is in Deploy', () => {
    const deployOf = (status: Task['status']) => flowTrack(ticket({ status }), [])[6]?.placeholder

    expect([deployOf('build'), deployOf('deploy')]).toEqual(['Not merged yet', 'Waiting to be merged'])
  })

  it('should say Build opened a pull request, leaving its link to the Code section', () => {
    const build = flowTrack(ticket({ status: 'test', github_pr_number: 165, github_pr_url: 'https://pr' }), [])[3]

    expect([build?.value, build?.href]).toEqual(['Pull request opened', null])
  })

  it('should say what the code review said in Review, and how far the test cases have got in Test', () => {
    const track = (passed: number, failed: number, total: number) =>
      flowTrack(ticket({ status: 'test', latest_review_result: 'approved' }), [], { total, passed, failed, left: 0 })
    const testOf = (passed: number, failed: number, total: number) => track(passed, failed, total)[5]?.value

    expect(track(0, 0, 0)[4]?.value).toBe('Approved')
    expect([testOf(3, 1, 9), testOf(4, 0, 9), testOf(9, 0, 9)]).toEqual(['1 failed', '4 of 9 passed', 'All 9 passed'])
    expect(track(0, 0, 0)[5]?.placeholder).toBe('Not tested yet')
  })

  it('should mark a blocked stage in trouble, and add Maintain only for a ticket in it', () => {
    expect(states(ticket({ status: 'build', blocked_reason: 'Waiting on the key' }))).toContain('build:attention')
    expect(states(ticket({ status: 'maintain' })).slice(-2)).toEqual(['done:done', 'maintain:active'])
    expect(states(ticket({ status: 'build' }))).not.toContain('maintain:todo')
  })
})
