import { describe, expect, it } from 'vitest'
import type { OrgCapabilitySlug } from '@/api/hooks/organizations'
import { visibleOrgSections } from '../visible-org-sections'

const allowing =
  (...allowed: OrgCapabilitySlug[]) =>
  (capability: OrgCapabilitySlug) =>
    allowed.includes(capability)
const labels = (...args: Parameters<typeof visibleOrgSections>) =>
  visibleOrgSections(...args).map((section) => section.label)

describe('visibleOrgSections', () => {
  it('should give everyone the overview, the projects and what they may do', () => {
    expect(labels({ can: allowing(), billingMode: undefined })).toEqual(['Overview', 'Projects', 'Permissions'])
  })

  it('should never list cohorts or work trials, whatever they may do', () => {
    expect(labels({ can: allowing('can_manage_programs', 'can_manage_members'), billingMode: undefined })).toEqual(
      expect.not.arrayContaining(['Cohorts', 'Work trials', 'Learners', 'Applicants']),
    )
  })

  it('should name the billing entry for what the workspace buys', () => {
    expect(labels({ can: allowing('can_manage_billing'), billingMode: 'credit' })).toEqual(
      expect.arrayContaining(['Credits', 'Budgets']),
    )
  })

  it('should call the billing entry the AI account on a self-hosted Studio, which buys nothing from us', () => {
    const listed = labels({ can: allowing('can_manage_billing'), billingMode: 'usage' })
    expect(listed).toEqual(expect.arrayContaining(['AI account', 'Budgets']))
    expect(listed).not.toContain('Subscription')
  })
})
