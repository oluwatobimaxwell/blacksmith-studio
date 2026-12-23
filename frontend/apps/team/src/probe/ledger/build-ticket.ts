import type {
  AgentSlugEnum,
  DomainEnum,
  LatestReviewResultEnum,
  Task,
  TaskPriorityEnum,
  TaskStatusEnum,
} from '@blacksmith/api'
import { LEDGER } from './ids'
import { personActor, personBrief, personId, type PersonKey } from './people'
import { teammateActor } from './teammates'
import { TICKET_DESCRIPTIONS } from './ticket-descriptions'

export interface TicketSpec {
  number: number
  title: string
  status: TaskStatusEnum
  domain: DomainEnum
  priority: TaskPriorityEnum
  person: PersonKey
  teammate: AgentSlugEnum
  pr?: number
  /** How its code review stands, where it differs from what its status implies. */
  review?: LatestReviewResultEnum
  /** The sprint it belongs to; Sprint 7 unless it waits in the backlog. */
  sprint?: string
}

const ALLOWED = { state: true, reason: '' }

/** One of Ledger's tickets, whole, from the few facts that tell it apart. */
export function buildTicket(spec: TicketSpec): Task {
  const code = `LDG-${spec.number}`
  const isDone = spec.status === 'done'
  return {
    id: `t-${spec.number}`,
    sprint: spec.sprint ?? LEDGER.sprintId,
    code,
    title: spec.title,
    description: TICKET_DESCRIPTIONS[spec.number] ?? '',
    status: spec.status,
    priority: spec.priority,
    domain: spec.domain,
    assignee_user: personId(spec.person),
    assignee_user_brief: personBrief(spec.person),
    assignee_agent_slug: spec.teammate,
    assignee: personActor(spec.person),
    teammate: teammateActor(spec.teammate),
    order: spec.number,
    due_date: null,
    completed_at: isDone ? '2026-12-01T15:00:00Z' : null,
    is_assigned: true,
    enrichment_error: '',
    github_branch: `ldg-${spec.number}`,
    github_branch_url: `https://github.com/ledger-team/ledger/tree/ldg-${spec.number}`,
    github_pr_number: spec.pr ?? null,
    github_pr_url: spec.pr ? `https://github.com/ledger-team/ledger/pull/${spec.pr}` : '',
    completion_note: '',
    latest_review_result: spec.review ?? (spec.status === 'in_review' ? 'pending' : isDone ? 'approved' : null),
    pull_request_status: spec.pr ? (isDone ? 'merged' : 'open') : null,
    walkthrough: null,
    walkthrough_required: false,
    needs_design_review: spec.domain === 'frontend' || spec.domain === 'design',
    design_review_result: '',
    design_review_required: spec.domain === 'frontend',
    created_by_user: personId('amara'),
    created_by_user_brief: personBrief('amara'),
    created_by: personActor('amara'),
    capabilities: { can_delete: ALLOWED, can_request_review: ALLOWED },
    responder_agent_slug: spec.teammate,
    is_locked: false,
    is_preview: false,
    waits_on: [],
    needed_by: [],
    chat_session_id: null,
    blocked_reason: '',
    blocked_at: null,
    expedite: false,
    created_at: '2026-11-27T10:00:00Z',
    updated_at: '2026-12-02T09:00:00Z',
  } as Task
}
