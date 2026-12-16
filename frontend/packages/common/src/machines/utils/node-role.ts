import type { NodeRoleEnum } from '@blacksmith/api'

/** What each part a server plays in its infrastructure is called. */
const NODE_ROLE_LABEL: Record<NodeRoleEnum, string> = { manager: 'Manager', worker: 'Worker' }

/** The part a server plays, its infrastructure's main named as such: the one its deploys run on. */
export function nodeRoleLabel(node: { id: string; role: NodeRoleEnum }, main: string | null | undefined): string {
  return node.id === main ? 'Main' : NODE_ROLE_LABEL[node.role]
}
