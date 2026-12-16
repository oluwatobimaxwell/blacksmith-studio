import type { Actor, AgentSlugEnum } from '@blacksmith/api'

/** Where the probe serves the teammates' portraits: copied from the backend's static files for the probe. */
const PORTRAITS = '/probe-agents'

const TEAMMATES: Record<string, { name: string; role: string }> = {
  adaeze: { name: 'Adaeze', role: 'Engineering Manager' },
  maya: { name: 'Maya', role: 'Tech Lead' },
  lars: { name: 'Lars', role: 'Staff Engineer' },
  naledi: { name: 'Naledi', role: 'Product Manager' },
  mei: { name: 'Mei', role: 'Product Designer' },
  ravi: { name: 'Ravi', role: 'Senior Frontend Engineer' },
  tunde: { name: 'Tunde', role: 'Senior Backend Engineer' },
  rosa: { name: 'Rosa', role: 'Senior Database Engineer' },
  yusuf: { name: 'Yusuf', role: 'Platform Engineer' },
  farah: { name: 'Farah', role: 'QA Engineer' },
  aleks: { name: 'Aleks', role: 'Security Engineer' },
}

export function teammatePortrait(slug: string): string {
  return `${PORTRAITS}/${slug}.webp`
}

/** An AI teammate as an actor, with their portrait. */
export function teammateActor(slug: AgentSlugEnum): Actor {
  const teammate = TEAMMATES[slug] ?? { name: slug, role: '' }
  return {
    id: slug,
    kind: 'agent',
    name: teammate.name,
    initials: teammate.name.slice(0, 2).toUpperCase(),
    avatar_url: teammatePortrait(slug),
    email: '',
    role: teammate.role,
  }
}
