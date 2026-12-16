import { describe, expect, it } from 'vitest'
import { roleChoices } from '../team-roles'

const values = (choices: ReturnType<typeof roleChoices>) => choices?.map((choice) => choice.value)

describe('roleChoices', () => {
  it('should let the owner give any role but owner', () => {
    expect(values(roleChoices('owner'))).toEqual(['member', 'billing', 'admin'])
    expect(values(roleChoices('owner', 'admin'))).toEqual(['member', 'billing', 'admin'])
  })

  it('should leave admins to the owner', () => {
    expect(values(roleChoices('admin'))).toEqual(['member', 'billing'])
    expect(roleChoices('admin', 'admin')).toBeUndefined()
  })

  it("should never change the owner's role, nor let anyone else change roles", () => {
    expect(roleChoices('owner', 'owner')).toBeUndefined()
    expect(roleChoices('billing')).toBeUndefined()
    expect(roleChoices(undefined)).toBeUndefined()
  })
})
