import { describe, expect, it } from 'vitest'
import { inviteFacts } from '../invite-facts'
import { inviteState } from '../invite-state'
import { inviteView } from '../invite-view'
import { TEAM_INVITE } from '../team-invite'
import { invite } from './fixtures'

describe('inviteView', () => {
  it('should ask a stranger to sign in, and the wrong account to switch', () => {
    expect(inviteView('open', null, 'ada@forge.dev')).toBe('sign_in')
    expect(inviteView('open', 'bo@forge.dev', 'ada@forge.dev')).toBe('wrong_account')
    expect(inviteView('open', ' ADA@forge.dev ', 'ada@forge.dev')).toBe('accept')
  })

  it('should say why an invite cannot be used before anything else', () => {
    expect(inviteView(inviteState(invite({ invite_expires_at: '2000-01-01T00:00:00Z' })), null, null)).toBe('expired')
    expect(inviteView(inviteState(invite({ status: 'removed' })), 'ada@forge.dev', 'ada@forge.dev')).toBe('revoked')
  })
})

describe('inviteFacts', () => {
  it("should show a version's own facts between who sent it and who to", () => {
    const version = { ...TEAM_INVITE, facts: () => [['Starts', 'Monday']] as [string, string][] }
    expect(inviteFacts(version, invite())).toEqual([
      ['From', 'Acme'],
      ['Starts', 'Monday'],
      ['Sent to', 'ada@forge.dev'],
    ])
  })
})
