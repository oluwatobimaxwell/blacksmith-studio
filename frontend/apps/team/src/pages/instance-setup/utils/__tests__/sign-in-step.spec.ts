import { describe, expect, it } from 'vitest'
import type { SetupReview, StepValue } from '@blacksmith/api'
import { reviewSteps } from '../review-steps'
import { STEP_PRESETS } from '../step-presets'
import { stepRowGroups } from '../step-row-groups'

const row = (name: string, value = ''): StepValue => ({
  name,
  secret: false,
  is_set: !!value,
  value,
  source: 'saved',
  required: true,
})

const ROWS = [
  'SIGN_IN_METHOD',
  'FIREBASE_API_KEY',
  'FIREBASE_AUTH_DOMAIN',
  'FIREBASE_PROJECT_ID',
  'FIREBASE_APP_ID',
  'FIREBASE_SERVICE_ACCOUNT',
].map((name) => row(name))

const fieldNames = (picked: string | undefined) =>
  stepRowGroups('sign_in', ROWS, picked).flatMap((group) => group.rows.map((shown) => shown.name))

describe('the sign-in step', () => {
  it('should ask for nothing more when people sign in with accounts on this Studio', () => {
    expect(fieldNames('password')).toEqual([])
  })

  it('should ask for the Firebase project when it signs in with Firebase', () => {
    expect(fieldNames('firebase')).toEqual(ROWS.slice(1).map((shown) => shown.name))
  })

  it('should show no fields until a way to sign in is picked', () => {
    expect(fieldNames(undefined)).toEqual([])
  })

  it('should pick the choice the saved value names', () => {
    const presets = STEP_PRESETS.sign_in ?? []
    expect(presets.find((preset) => preset.matches({ SIGN_IN_METHOD: 'firebase' }))?.key).toBe('firebase')
    expect(presets.find((preset) => preset.matches({}))).toBeUndefined()
  })

  it('should sum the step up in the review by how people sign in', () => {
    const summary = (rows: StepValue[]) =>
      reviewSteps({
        owner_email: '',
        workspace_name: '',
        checks: [],
        steps_done: ['sign_in'],
        required_steps: [],
        steps: { sign_in: rows },
      } as unknown as SetupReview).find((step) => step.key === 'sign_in')?.summary

    expect(summary([row('SIGN_IN_METHOD', 'password')])).toBe('Accounts on this Studio')
    expect(summary([row('SIGN_IN_METHOD', 'firebase'), row('FIREBASE_PROJECT_ID', 'acme-studio')])).toBe('acme-studio')
  })
})
