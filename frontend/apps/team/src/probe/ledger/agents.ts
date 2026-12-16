import { LEDGER } from './ids'

interface AgentSeed {
  slug: string
  name: string
  role: string
  roleKey: string
  pronouns: string
  intro: string
  duties: string[]
}

const SEEDS: AgentSeed[] = [
  {
    slug: 'adaeze',
    name: 'Adaeze',
    role: 'Engineering Manager',
    roleKey: 'em',
    pronouns: 'she/her',
    intro: 'Adaeze, EM. I plan the sprints with you and keep the work moving.',
    duties: ['plan_sprints'],
  },
  {
    slug: 'maya',
    name: 'Maya',
    role: 'Tech Lead',
    roleKey: 'tl',
    pronouns: 'she/her',
    intro: 'Maya. Ask me about the codebase, or for a quick change.',
    duties: [],
  },
  {
    slug: 'lars',
    name: 'Lars',
    role: 'Staff Engineer',
    roleKey: 'staff',
    pronouns: 'he/him',
    intro: 'Lars. I read every pull request before it merges.',
    duties: ['review_pull_requests'],
  },
  {
    slug: 'naledi',
    name: 'Naledi',
    role: 'Product Manager',
    roleKey: 'pm',
    pronouns: 'she/her',
    intro: 'Naledi. What are we building, and who is it for?',
    duties: [],
  },
  {
    slug: 'mei',
    name: 'Mei',
    role: 'Product Designer',
    roleKey: 'designer',
    pronouns: 'she/her',
    intro: 'Mei. I care how it looks and how it feels.',
    duties: [],
  },
  {
    slug: 'ravi',
    name: 'Ravi',
    role: 'Senior Frontend Engineer',
    roleKey: 'senior_fe',
    pronouns: 'he/him',
    intro: 'Ravi. Frontend tickets come to me.',
    duties: [],
  },
  {
    slug: 'tunde',
    name: 'Tunde',
    role: 'Senior Backend Engineer',
    roleKey: 'senior_be',
    pronouns: 'he/him',
    intro: 'Tunde. Backend and APIs.',
    duties: [],
  },
  {
    slug: 'rosa',
    name: 'Rosa',
    role: 'Senior Database Engineer',
    roleKey: 'senior_db',
    pronouns: 'she/her',
    intro: 'Rosa. Schemas, migrations and queries.',
    duties: [],
  },
  {
    slug: 'yusuf',
    name: 'Yusuf',
    role: 'Platform Engineer',
    roleKey: 'devops',
    pronouns: 'he/him',
    intro: 'Yusuf. Servers, deploys and environments.',
    duties: [],
  },
  {
    slug: 'farah',
    name: 'Farah',
    role: 'QA Engineer',
    roleKey: 'qa',
    pronouns: 'she/her',
    intro: 'Farah. I write the test cases.',
    duties: [],
  },
  {
    slug: 'aleks',
    name: 'Aleks',
    role: 'Security Engineer',
    roleKey: 'security',
    pronouns: 'they/them',
    intro: 'Aleks. I find and fix security problems.',
    duties: [],
  },
]

/** An AI teammate as the agents endpoints return one, its portrait where the backend serves it. */
function agent(seed: AgentSeed) {
  return {
    slug: seed.slug,
    name: seed.name,
    role: seed.role,
    pronouns: seed.pronouns,
    intro: seed.intro,
    email: 'hello@ledger.dev',
    phone: '',
    avatar_url: `${LEDGER.apiUrl}/static/agents/512/${seed.slug}.webp`,
    role_key: seed.roleKey,
    duties: seed.duties,
  }
}

export const LEDGER_AGENTS = SEEDS.map(agent)

/** The agent of the plain chats: not on the team, so only found by its slug. */
const PLAIN_CHAT_AGENT = agent({
  slug: 'agent',
  name: 'Agent',
  role: 'Agent',
  roleKey: 'agent',
  pronouns: '',
  intro: 'Ask me about the project.',
  duties: [],
})

export function agentBySlug(slug: string) {
  return [...LEDGER_AGENTS, PLAIN_CHAT_AGENT].find((one) => one.slug === slug)
}

export function agentByRole(roleKey: string) {
  return LEDGER_AGENTS.find((one) => one.role_key === roleKey)
}
