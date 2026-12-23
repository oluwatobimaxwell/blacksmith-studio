import type { Project, Sprint } from '@blacksmith/api'
import { buildProject } from '@/__tests__/mocks/fixtures'
import { buildSprint } from '@/__tests__/mocks/fixtures'
import { LEDGER } from './ids'
import { personActor, personBrief, personId, type PersonKey } from './people'
import { teammateActor } from './teammates'

export const LEDGER_PROJECT: Project = buildProject({
  id: LEDGER.projectId,
  organization: LEDGER.workspaceId,
  name: 'Ledger',
  specialization: 'fullstack',
  effective_specialization: 'fullstack',
  setup_status: 'complete',
  repo_full_name: 'ledger-team/ledger',
  github_installation_id: 48_211_907,
  // Amara runs the project: every manager's control shows, as for a team lead.
  can_manage: true,
  can_manage_sprints: true,
  can_manage_members: true,
  is_professional: true,
  is_flow: false,
  is_apprenticeship: false,
  my_membership: {
    id: 'membership-amara',
    archetype: 'startup-senior',
    specialization: 'fullstack',
    discipline: 'fullstack',
    level: 3,
    onboarding_completed_at: '2026-06-02T10:00:00Z',
    is_owner: true,
  },
  created_at: '2026-06-02T09:00:00Z',
  updated_at: '2026-12-02T09:40:00Z',
})

const MEMBERS: PersonKey[] = ['amara', 'daniel', 'sofia', 'kenji', 'ines']

/** The sprint running now, a week from its end. */
export const LEDGER_SPRINT: Sprint = buildSprint({
  id: LEDGER.sprintId,
  project: LEDGER.projectId,
  number: 7,
  code: 'S7',
  name: 'Invoices that pay themselves',
  goal: 'Clients pay invoices from a link, reminders go out on their own, and partial payments add up.',
  status: 'active',
  start_date: '2026-11-27',
  end_date: '2026-12-11',
  started_at: '2026-11-27T09:00:00Z',
  created_at: '2026-11-25T14:00:00Z',
  updated_at: '2026-12-02T09:40:00Z',
  health: 'on_track',
  members: [
    ...MEMBERS.map((key, index) => ({
      id: `member-${key}`,
      user: personId(key),
      user_brief: personBrief(key),
      agent_slug: '' as never,
      actor: personActor(key),
      role: index === 0 ? ('lead' as const) : ('contributor' as const),
      created_at: '2026-11-25T14:00:00Z',
    })),
    {
      id: 'member-adaeze',
      user: null,
      user_brief: null,
      agent_slug: 'adaeze',
      actor: teammateActor('adaeze'),
      role: 'lead',
      created_at: '2026-11-25T14:00:00Z',
    },
  ],
  task_counts: {
    total: 16,
    draft: 0,
    todo: 3,
    in_progress: 3,
    in_review: 1,
    qa: 1,
    design_review: 1,
    backlog: 0,
    plan: 0,
    design: 0,
    build: 0,
    test: 0,
    deploy: 0,
    maintain: 0,
    walkthrough: 0,
    blocked: 1,
    completed: 6,
    cancelled: 0,
  },
} as Partial<Sprint>)
