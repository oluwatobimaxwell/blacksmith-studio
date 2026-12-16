import type { Team, Teammate } from '@blacksmith/api'
import { LEDGER_AGENTS } from './agents'
import { PEOPLE, personBrief, type PersonKey } from './people'

const TEAMS: Record<string, Team> = {
  leadership: {
    id: 'leadership',
    label: 'Leadership',
    short_label: 'Leadership',
    description: 'They set direction, hold the line, and unblock you when something is stuck.',
    order: 1,
  },
  product_design: {
    id: 'product_design',
    label: 'Product & design',
    short_label: 'Product',
    description: 'They shape what gets built, who it is for, and how it should feel.',
    order: 2,
  },
  engineering: {
    id: 'engineering',
    label: 'Engineering Core',
    short_label: 'Engineering',
    description: 'Web, services, data, infra: the people writing what runs in production.',
    order: 3,
  },
  quality: {
    id: 'quality',
    label: 'Quality & security',
    short_label: 'Quality',
    description: 'Tests, hardening, edge cases. They pressure-test the work before it ships.',
    order: 4,
  },
}

/** Which sub-team each AI teammate sits in, as the backend groups them. */
const TEAM_OF: Record<string, keyof typeof TEAMS> = {
  adaeze: 'leadership',
  maya: 'leadership',
  lars: 'leadership',
  naledi: 'product_design',
  mei: 'product_design',
  ravi: 'engineering',
  tunde: 'engineering',
  rosa: 'engineering',
  yusuf: 'engineering',
  farah: 'quality',
  aleks: 'quality',
}

const ROLES: Record<PersonKey, string> = {
  amara: 'Founder',
  daniel: 'Backend developer',
  sofia: 'Product designer',
  kenji: 'Full-stack developer',
  ines: 'Frontend developer',
}

const BLANK = {
  pronouns: '',
  phone: '',
  intro: '',
  has_unread: false,
  latest_message: null,
  archetype: '',
  specialization: '',
  level: null,
  onboarding_completed_at: null,
}

function person(key: PersonKey, viewer: PersonKey): Teammate {
  const { id, name, email } = PEOPLE[key]
  return {
    ...BLANK,
    kind: 'human',
    id: `user-${id}`,
    name,
    role: ROLES[key],
    email,
    avatar_url: '',
    initials: personBrief(key).initials,
    team: null,
    is_owner: key === 'amara',
    is_you: key === viewer,
    slug: null,
    role_key: '',
    duties: [],
    user_id: id,
    joined_at: '2026-09-01T09:00:00Z',
  }
}

/** Everyone on Ledger as the team endpoints list them: its five people, then its eleven AI teammates. */
export function ledgerTeam(viewer: PersonKey): Teammate[] {
  const people = (Object.keys(PEOPLE) as PersonKey[]).map((key) => person(key, viewer))
  const agents = LEDGER_AGENTS.map((agent): Teammate => ({
    ...BLANK,
    kind: 'agent',
    id: `agent-${agent.slug}`,
    name: agent.name,
    role: agent.role,
    pronouns: agent.pronouns,
    email: agent.email,
    avatar_url: agent.avatar_url,
    initials: agent.name.slice(0, 2).toUpperCase(),
    team: TEAMS[TEAM_OF[agent.slug] ?? 'engineering'] ?? null,
    is_owner: false,
    is_you: false,
    slug: agent.slug,
    intro: agent.intro,
    role_key: agent.role_key,
    duties: agent.duties as Teammate['duties'],
    user_id: null,
    joined_at: '2026-09-01T09:00:00Z',
  }))
  return [...people, ...agents]
}
