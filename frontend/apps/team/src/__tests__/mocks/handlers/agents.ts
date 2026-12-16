import { http, HttpResponse } from 'msw'
import { paginated } from '../fixtures'

const API_URL = 'http://localhost:8000'

const ADAEZE = {
  slug: 'adaeze',
  name: 'Adaeze',
  role: 'Engineering Manager',
  pronouns: 'she/her',
  intro: "Welcome in. Adaeze, EM. I'll mostly be the one keeping us aligned.",
  email: 'hello@blacksmithexp.dev',
  phone: '+234 001 BLACKSMITHEXP',
  avatar_url: `${API_URL}/static/agents/512/adaeze.webp`,
  role_key: 'em',
  duties: ['plan_sprints'],
}

// The reviewer. Reviews are the staff engineer's, and the banner that
// announces one now reads the agent rather than spelling a name into
// its copy — so the role has to resolve here too.
const LARS = {
  slug: 'lars',
  name: 'Lars',
  role: 'Staff Engineer',
  pronouns: 'he/him',
  intro: 'Lars. I read the diffs before they read you.',
  email: 'hello@blacksmithexp.dev',
  phone: '+234 001 BLACKSMITHEXP',
  avatar_url: `${API_URL}/static/agents/512/lars.webp`,
  role_key: 'staff',
  duties: ['review_pull_requests'],
}

/** The EM as the teammates roster lists her: one agent, no humans. */
const ADAEZE_TEAMMATE = {
  ...ADAEZE,
  kind: 'agent',
  id: `agent:${ADAEZE.slug}`,
  initials: 'A',
  team: null,
  is_you: false,
  has_unread: false,
  latest_message: null,
  user_id: null,
  archetype: '',
  specialization: '',
  level: null,
  joined_at: null,
  onboarding_completed_at: null,
}

export const agentHandlers = [
  http.get(`${API_URL}/api/ai/teammates/`, () => HttpResponse.json([ADAEZE_TEAMMATE])),
  http.get(`${API_URL}/api/ai/calls/`, () => HttpResponse.json(paginated([]))),
  http.get(`${API_URL}/api/ai/agents/`, () => HttpResponse.json([ADAEZE, LARS])),
  http.get(`${API_URL}/api/ai/agents/adaeze/`, () => HttpResponse.json(ADAEZE)),
  http.get(`${API_URL}/api/ai/agents/by-role/em/`, () => HttpResponse.json(ADAEZE)),
  http.get(`${API_URL}/api/ai/agents/by-role/staff/`, () => HttpResponse.json(LARS)),
]
