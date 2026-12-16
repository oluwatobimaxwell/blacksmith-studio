import type { DiagramNode } from '@/data/diagrams/diagram-node'
import type { Point } from '@/data/shared/point'

/** What the whole team's context is made of: the same for every person and the agent in every chat. Docs come
 *  last, where what the agent writes back comes in. */
export const CONTEXT_SOURCES: DiagramNode[] = [
  { title: 'Codebase', detail: 'Its files and its branches' },
  { title: 'Sprint and tickets', detail: 'What to build, and why' },
  { title: 'Logs', detail: 'Server and security logs' },
  { title: 'Connectors', detail: 'Linear, Stripe and more' },
  { title: 'Docs', detail: "The project's and the repo's" },
]

/** What the agent starts a ticket with, then gathers as it works. */
export const CONTEXT_GATHERED = [
  'The project and its sprint',
  'The ticket',
  'Files it searches and reads',
  'Docs and logs it reads',
  'A deeper look, when it needs one',
]

export const CONTEXT_MODEL: DiagramNode = { title: 'DeepSeek', detail: 'or Claude, or OpenAI' }

/** What happens to the change before it merges, in order. */
export const CONTEXT_CHECKS = ['Tests run', 'Pull request', 'A person reviews']

/** What goes back into the team's context after the work. */
export const CONTEXT_LOOP = 'Docs written back, for the next ticket'

/** The diagram in words: under it on a wide screen, in its place on a phone. */
export const CONTEXT_STEPS: Point[] = [
  {
    title: 'One context for the team',
    body: 'The codebase, the sprint and tickets, the docs, the server and security logs and your connectors, the same for every person and for the agent in every chat.',
  },
  {
    title: 'Gathered for each ticket',
    body: 'The agent starts from the project, the sprint and the ticket, then searches and reads whatever else the work needs.',
  },
  {
    title: 'Checked before it merges',
    body: 'DeepSeek, Claude or OpenAI writes the change, the tests run, and a person reviews the pull request. What changed goes back into the docs.',
  },
]
