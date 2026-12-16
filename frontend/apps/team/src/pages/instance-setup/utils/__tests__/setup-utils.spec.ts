import { describe, expect, it } from 'vitest'
import type { CheckResult, SetupReview } from '@blacksmith/api'
import { firstOpenStep } from '../first-open-step'
import { githubReturn } from '../github-return'
import { groupChecks } from '../group-checks'
import { missingStepsLine } from '../missing-steps-line'
import { reviewSteps } from '../review-steps'

const check = (over: Partial<CheckResult>): CheckResult => ({
  key: 'redis',
  title: 'Redis',
  group: 'queues',
  group_label: 'Cache and queues',
  kind: 'required',
  status: 'passed',
  finding: '',
  fix: '',
  blocks_setup: false,
  ...over,
})

const REQUIRED = ['checks', 'address', 'storage', 'sign_in', 'owner', 'ai', 'email', 'workspace']

describe('firstOpenStep', () => {
  it('should pick up at the first step not done', () => {
    expect(firstOpenStep(['checks', 'address'], REQUIRED)).toBe(3)
  })

  it('should land on the review once every required step is done, skipped ones included', () => {
    expect(firstOpenStep(REQUIRED, REQUIRED)).toBe(11)
  })

  it('should not stop at a step the backend does not require', () => {
    expect(firstOpenStep(['checks', 'address', 'storage', 'sign_in', 'owner', 'ai'], REQUIRED)).toBe(8)
  })
})

describe('groupChecks', () => {
  it('should keep the groups in the order they first appear', () => {
    const groups = groupChecks([
      check({ key: 'a', group_label: 'Database' }),
      check({ key: 'b', group_label: 'Search' }),
      check({ key: 'c', group_label: 'Database' }),
    ])
    expect(groups.map((group) => [group.label, group.checks.length])).toEqual([
      ['Database', 2],
      ['Search', 1],
    ])
  })
})

describe('reviewSteps', () => {
  const review = {
    owner_email: 'ada@acme.dev',
    workspace_name: '',
    checks: [],
    steps_done: ['checks', 'address', 'owner'],
    required_steps: ['checks', 'address', 'storage', 'owner', 'workspace'],
    steps: {
      address: [
        {
          name: 'TEAM_APP_URL',
          secret: false,
          is_set: true,
          value: 'https://studio.acme.dev',
          source: 'saved',
          required: true,
        },
      ],
    },
  } as unknown as SetupReview
  const byKey = Object.fromEntries(reviewSteps(review).map((step) => [step.key, step]))

  it('should say what a done step holds', () => {
    expect(byKey.address).toMatchObject({ state: 'done', summary: 'https://studio.acme.dev' })
    expect(byKey.owner).toMatchObject({ state: 'done', summary: 'ada@acme.dev' })
  })

  it('should tell a required step still to do from an optional one skipped', () => {
    expect(byKey.storage?.state).toBe('missing')
    expect(byKey.github?.state).toBe('skipped')
  })

  it('should leave out the welcome and the review itself', () => {
    expect(byKey.welcome).toBeUndefined()
    expect(byKey.review).toBeUndefined()
  })
})

describe('missingStepsLine', () => {
  it('should name the steps still to do', () => {
    expect(missingStepsLine(['owner', 'checks'])).toBe('Still to do: System check and Owner account.')
  })
})

describe('githubReturn', () => {
  it('should read the code and state GitHub came back with', () => {
    expect(githubReturn('?code=abc&state=signed')).toEqual({ code: 'abc', state: 'signed' })
  })

  it('should ignore a load that is not a return from GitHub', () => {
    expect(githubReturn('?code=abc')).toBeNull()
    expect(githubReturn('')).toBeNull()
  })
})
