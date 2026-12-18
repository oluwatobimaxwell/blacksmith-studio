import type { ProjectDocument, Task } from '@blacksmith/api'
import type { PathReference } from './code-references'

/** One thing an `@` can point a message at. */
export type MentionItem =
  | { kind: 'code'; key: string; reference: PathReference }
  | { kind: 'ticket'; key: string; task: Task }
  | { kind: 'artifact'; key: string; doc: ProjectDocument }

export interface MentionGroup {
  label: string
  items: MentionItem[]
}

const SHOWN = { code: 8, ticket: 5, artifact: 5 } as const

/** What an `@` search found, in groups by where it lives, each kept short, the empty ones left out. */
export function mentionGroups(
  code: readonly PathReference[],
  tickets: readonly Task[],
  artifacts: readonly ProjectDocument[],
): MentionGroup[] {
  const groups: MentionGroup[] = [
    {
      label: 'Code',
      items: code.slice(0, SHOWN.code).map((reference) => ({ kind: 'code', key: `code:${reference.path}`, reference })),
    },
    {
      label: 'Tickets',
      items: tickets.slice(0, SHOWN.ticket).map((task) => ({ kind: 'ticket', key: `ticket:${task.id}`, task })),
    },
    {
      label: 'Artifacts',
      items: artifacts.slice(0, SHOWN.artifact).map((doc) => ({ kind: 'artifact', key: `artifact:${doc.id}`, doc })),
    },
  ]
  return groups.filter((group) => group.items.length > 0)
}
