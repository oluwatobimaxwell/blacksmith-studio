import type { OrgProjectMember } from '@blacksmith/api'
import { PEOPLE, personBrief, type PersonKey } from './people'

const ARCHETYPES: Record<PersonKey, OrgProjectMember['archetype']> = {
  amara: 'startup-senior',
  daniel: 'craft-senior',
  sofia: 'big-tech-senior',
  kenji: 'startup-senior',
  ines: 'craft-senior',
}
const SPECIALIZATIONS: Record<PersonKey, OrgProjectMember['specialization']> = {
  amara: 'fullstack',
  daniel: 'backend',
  sofia: 'frontend',
  kenji: 'fullstack',
  ines: 'frontend',
}
const LEVELS: Record<PersonKey, number> = { amara: 4, daniel: 3, sofia: 3, kenji: 3, ines: 2 }

/** Ledger's people as its roster lists them. */
export const LEDGER_MEMBERS: OrgProjectMember[] = (Object.keys(PEOPLE) as PersonKey[]).map((key) => {
  return {
    id: `member-${key}`,
    user: personBrief(key),
    email: PEOPLE[key].email,
    archetype: ARCHETYPES[key],
    specialization: SPECIALIZATIONS[key],
    onboarding_completed_at: '2026-09-02T10:00:00Z',
    is_owner: key === 'amara',
    created_at: '2026-09-01T09:00:00Z',
    average_level: LEVELS[key],
  }
})
