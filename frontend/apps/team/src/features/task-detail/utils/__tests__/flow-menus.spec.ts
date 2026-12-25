import { describe, expect, it } from 'vitest'
import { flowMenus } from '../flow-menus'

const branch = [{ label: 'Link a branch', onClick: () => {} }]
const pr = [{ label: 'Link a pull request', onClick: () => {} }]

describe('flowMenus', () => {
  it('should give Build no menu before the ticket reaches it', () => {
    expect(flowMenus({ branch, pr }, 'specs')).toEqual({})
  })

  it("should give Build the pull request's menu once there is one, the branch's until then", () => {
    expect(flowMenus({ branch, pr }, 'build')).toEqual({ build: pr })
    expect(flowMenus({ branch, pr: [] }, 'build')).toEqual({ build: branch })
  })
})
