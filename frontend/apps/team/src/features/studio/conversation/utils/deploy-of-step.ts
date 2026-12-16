import type { Deployment, Environment } from '@blacksmith/api'
import { branchEnvironmentOf } from '@blacksmith/common/environments'

/** A deploy started a moment before its step was recorded still belongs to it. */
const LEEWAY_MS = 60_000

/** The deploy a `deploy_branch` step started: its branch's newest, once it began after the step; none before. */
export function deployOfStep(
  environments: readonly Environment[] | undefined,
  branch: string,
  at: string | null,
): Deployment | null {
  const latest = branchEnvironmentOf(environments, branch)?.latest ?? null
  if (!latest || !at) return latest
  return Date.parse(latest.created_at) >= Date.parse(at) - LEEWAY_MS ? latest : null
}
