import type { DeployTarget } from '@blacksmith/api'

/** Servers linked already, grouped as they deploy together, that an environment can share. */
export interface ServerChoice {
  id: string
  /** Its servers by name. */
  servers: string
  /** The project's environments that deploy to them, or that none does yet. */
  usedBy: string
}

type Listed = { id: string; project: string | null; nodes: readonly { name: string }[] }

/** The servers an environment can deploy to besides linking new ones: those of the project's own or shared with its
 *  workspace, never another project's own, with at least one server, other than those it deploys to now. */
export function serverChoices(
  infrastructures: readonly Listed[],
  environments: readonly Pick<DeployTarget, 'name' | 'infrastructure'>[],
  projectId: string,
  currentId: string,
): ServerChoice[] {
  return infrastructures
    .filter((each) => (!each.project || each.project === projectId) && each.nodes.length > 0 && each.id !== currentId)
    .map((each) => {
      const users = environments
        .filter((environment) => environment.infrastructure === each.id)
        .map((environment) => environment.name)
      return {
        id: each.id,
        servers: each.nodes.map((node) => node.name).join(', '),
        usedBy: users.length > 0 ? `Used by ${users.join(', ')}` : 'Not used by an environment yet',
      }
    })
}
