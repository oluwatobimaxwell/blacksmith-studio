import type { DeploySetup, EnvironmentKindEnum, InfrastructureChoice, MachineChoice } from '@blacksmith/api'

export type TargetField = 'production_target' | 'staging_target' | 'feature_target'

/** A kind of environment the project's deploys go to, the setup's field for where it deploys, and what it is called. */
export interface DeployTargetKind {
  kind: DeployedKind
  field: TargetField
  label: string
}

/** The kinds the project's deploys go to, each to the oldest environment of its type. */
export type DeployedKind = Exclude<EnvironmentKindEnum, 'other'>

const BY_KIND: Record<DeployedKind, DeployTargetKind> = {
  production: { kind: 'production', field: 'production_target', label: 'Production' },
  staging: { kind: 'staging', field: 'staging_target', label: 'Staging' },
  feature: { kind: 'feature', field: 'feature_target', label: 'Feature environments' },
}

/** Each kind, in the order pages show them. */
export const DEPLOY_TARGETS: readonly DeployTargetKind[] = [BY_KIND.production, BY_KIND.staging, BY_KIND.feature]

/** What an environment's type is called: one the project's deploys go to, or Other. */
export function kindLabel(kind: string): string {
  return kind in BY_KIND ? BY_KIND[kind as DeployedKind].label : 'Other'
}

/** Where an environment of `kind` deploys, among those the setup offers. */
export function targetOf(
  setup: Pick<DeploySetup, TargetField | 'infrastructures'> | undefined,
  kind: EnvironmentKindEnum,
): InfrastructureChoice | null {
  const field = DEPLOY_TARGETS.find((each) => each.kind === kind)?.field
  return (field && setup?.infrastructures.find((each) => each.id === setup[field])) || null
}

/** The node an infrastructure deploys on, its main, as the server says: its only node while it has one. */
export function nodeOf<Node extends Pick<MachineChoice, 'id'>>(
  infrastructure: { nodes: readonly Node[]; main?: string | null } | null | undefined,
): Node | null {
  const nodes = infrastructure?.nodes ?? []
  return nodes.find((node) => node.id === infrastructure?.main) ?? nodes[0] ?? null
}
