import type { EnrollmentInvitePreview } from '@blacksmith/api'

export function invite(overrides: Partial<EnrollmentInvitePreview> = {}): EnrollmentInvitePreview {
  return {
    id: 'e1',
    organization: 'org-1',
    organization_name: 'Acme',
    organization_kind: 'team',
    invited_email: 'ada@forge.dev',
    status: 'invited',
    accepted_at: null,
    invite_expires_at: '2099-01-01T00:00:00Z',
    invited_to_project: null,
    invited_to_project_name: null,
    program: null,
    ...overrides,
  } as EnrollmentInvitePreview
}
