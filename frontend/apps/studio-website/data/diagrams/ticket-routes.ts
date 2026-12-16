import type { DiagramNode } from '@/data/diagrams/diagram-node'

/** A teammate who builds tickets, and the kind of work that sends a ticket to them. */
export interface TicketRoute extends DiagramNode {
  /** The kind, short, as the ticket shows it while it is routed. */
  kind: string
}

/** Who builds each kind of work. */
export const TICKET_ROUTES: TicketRoute[] = [
  { title: 'Ravi', detail: 'Frontend', kind: 'Frontend' },
  { title: 'Tunde', detail: 'Backend, AI engineering', kind: 'Backend' },
  { title: 'Rosa', detail: 'Database', kind: 'Database' },
  { title: 'Mei', detail: 'Design', kind: 'Design' },
  { title: 'Yusuf', detail: 'DevOps', kind: 'DevOps' },
  { title: 'Farah', detail: 'QA', kind: 'QA' },
  { title: 'Aleks', detail: 'Security', kind: 'Security' },
  { title: 'Maya', detail: 'Full-stack, mobile, ML, the rest', kind: 'Full-stack' },
]

export const TICKET_NODE: DiagramNode = { title: 'A ticket', detail: 'Its kind of work' }
export const PULL_REQUEST_NODE: DiagramNode = { title: 'Pull request', detail: 'From whoever built it' }
export const REVIEWER_NODE: DiagramNode = { title: 'Lars, Staff Engineer', detail: 'Reviews, never builds' }
