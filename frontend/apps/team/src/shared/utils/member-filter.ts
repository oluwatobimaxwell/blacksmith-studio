import type { ProjectMembership, Task } from '@blacksmith/api'

/** Everyone's work: no one picked. */
export const MEMBER_ANYONE = null
/** Work no one holds. */
export const MEMBER_UNASSIGNED = 'unassigned'

/** One person or agent who can be picked to narrow work to theirs. */
export interface MemberOption {
  /** `${kind}:${id}`. */
  key: string
  /** "You" for whoever is reading. */
  name: string
  avatarUrl?: string
  isSelf: boolean
}

/** The key a signed-in person's own work is picked by. */
export const selfMemberKey = (userId: number | null) => (userId === null ? null : `user:${userId}`)

const taskMemberKey = (task: Task) => (task.assignee ? `${task.assignee.kind}:${task.assignee.id}` : null)

const youFirst = (options: MemberOption[]) =>
  options.sort((a, b) => (a.isSelf !== b.isSelf ? (a.isSelf ? -1 : 1) : a.name.localeCompare(b.name)))

/** Who holds the tasks, people and agents alike, you first, then by name. */
export function memberOptionsOfTasks(tasks: readonly Task[], currentUserId: number | null): MemberOption[] {
  const selfKey = selfMemberKey(currentUserId)
  const seen = new Map<string, MemberOption>()
  for (const task of tasks) {
    const key = taskMemberKey(task)
    if (!key || !task.assignee || seen.has(key)) continue
    const isSelf = key === selfKey
    seen.set(key, {
      key,
      name: isSelf ? 'You' : task.assignee.name,
      avatarUrl: task.assignee.avatar_url || undefined,
      isSelf,
    })
  }
  return youFirst([...seen.values()])
}

/** The project's people, you first, then by name. */
export function memberOptionsOfRoster(
  members: readonly ProjectMembership[],
  currentUserId: number | null,
): MemberOption[] {
  return youFirst(
    members.map(({ user }) => {
      const isSelf = user.id === currentUserId
      return {
        key: `user:${user.id}`,
        name: isSelf ? 'You' : user.name,
        avatarUrl: user.avatar_url || undefined,
        isSelf,
      }
    }),
  )
}

/** The tasks held by whoever is picked: all of them for anyone, those no one holds for unassigned. */
export function filterTasksByMember(tasks: Task[], selected: string | null): Task[] {
  if (selected === MEMBER_ANYONE) return tasks
  if (selected === MEMBER_UNASSIGNED) return tasks.filter((task) => !task.assignee)
  return tasks.filter((task) => taskMemberKey(task) === selected)
}

/** The person a pick names, by their user id; null for anyone, unassigned or an agent. */
export function memberUserId(selected: string | null): number | null {
  const match = selected?.match(/^user:(\d+)$/)
  return match ? Number(match[1]) : null
}

/** What the filter shows for the pick. */
export function memberLabel(selected: string | null, options: readonly MemberOption[]): string {
  if (selected === MEMBER_UNASSIGNED) return 'Unassigned'
  return options.find((option) => option.key === selected)?.name ?? 'Anyone'
}
