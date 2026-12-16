import type { AuthUser } from '@blacksmith/auth'
import type { Actor, UserBrief } from '@blacksmith/api'

/** One person on Ledger's team. */
interface Person {
  id: number
  name: string
  email: string
}

export const PEOPLE = {
  amara: { id: 1, name: 'Amara Okafor', email: 'amara@ledger.dev' },
  daniel: { id: 2, name: 'Daniel Reyes', email: 'daniel@ledger.dev' },
  sofia: { id: 3, name: 'Sofia Lindqvist', email: 'sofia@ledger.dev' },
  kenji: { id: 4, name: 'Kenji Watanabe', email: 'kenji@ledger.dev' },
  ines: { id: 5, name: 'Ines Duarte', email: 'ines@ledger.dev' },
} satisfies Record<string, Person>

export type PersonKey = keyof typeof PEOPLE

function initials(name: string): string {
  return name
    .split(' ')
    .map((part) => part[0])
    .join('')
}

/** A person as the API names them in a brief: no photo, so the app shows their initials. */
export function personBrief(key: PersonKey): UserBrief {
  const person = PEOPLE[key]
  return { id: person.id, name: person.name, initials: initials(person.name), avatar_url: '' }
}

/** A person as an actor, the way tickets and chats name who did something. */
export function personActor(key: PersonKey): Actor {
  const person = PEOPLE[key]
  return {
    id: String(person.id),
    kind: 'user',
    name: person.name,
    initials: initials(person.name),
    avatar_url: '',
    email: person.email,
    role: '',
  }
}

export function personId(key: PersonKey): number {
  return PEOPLE[key].id
}

export function isPersonKey(key: string): key is PersonKey {
  return key in PEOPLE
}

/** Whom the probe is signed in as: Amara, the team lead, unless a shot needs someone else. */
export function ledgerViewer(key: PersonKey): AuthUser {
  return {
    id: `firebase-${key}`,
    email: PEOPLE[key].email,
    displayName: PEOPLE[key].name,
    photoURL: null,
    emailVerified: true,
    providerId: 'password',
  }
}

/** The person as `/api/auth/me/` returns them, in Ledger's team workspace. */
export function ledgerMe(key: PersonKey, workspaceId: string) {
  const [firstName, lastName] = PEOPLE[key].name.split(' ')
  return {
    id: PEOPLE[key].id,
    email: PEOPLE[key].email,
    first_name: firstName,
    last_name: lastName,
    date_joined: '2026-03-02T09:00:00Z',
    workspaces: [{ id: workspaceId, name: 'Ledger', kind: 'team', ...(key === 'amara' ? { role: 'owner' } : {}) }],
    apprentice_enrollments: [{ id: workspaceId, name: 'Ledger', kind: 'team' }],
  }
}

/** The project's agent, as it signs what it writes. */
export const AGENT_ACTOR: Actor = {
  id: 'agent:maya',
  kind: 'agent',
  name: 'Agent',
  initials: 'A',
  avatar_url: '',
  email: '',
  role: '',
}
