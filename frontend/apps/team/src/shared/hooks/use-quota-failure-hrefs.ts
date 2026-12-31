import { useMemo } from 'react'
import type { QuotaAction } from '@blacksmith/api'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/shared/hooks/use-build-path'
import { useCurrentProject, useDefaultWorkspaceId } from '@blacksmith/common/hooks'

/**
 * Where each quota resolution leads, for the current workspace.
 *
 * The server names the action that would move a limit; routing is the
 * client's business. Keeping the map here means a surface that hits a
 * quota — a chat send, a call start — offers the same destination for
 * the same reason, and a route change lands in one place.
 *
 * **Falls back to the reader's default workspace.** The id normally
 * comes off the URL, which works everywhere a route is workspace-scoped
 * and nowhere else — and the learning section is not: its paths are
 * `/learning/:specialization/…`. So on every learning surface this
 * returned an empty map, `describeSendFailure` found no href, and a
 * refused lesson offered nothing but a retry that would be refused
 * again. Billing is per-workspace and a reader has one by default, so
 * guessing it is right where the URL is silent.
 *
 * A team pays only with credits, so the server never asks it to
 * upgrade a plan: there is no `upgrade_plan` link.
 *
 * Still empty when even that is unknown — `useMe` has not resolved, or
 * the account has no workspace at all. A link that cannot be built is
 * worse than no link, so callers render nothing rather than a dead one.
 */
export function useQuotaFailureHrefs(): Partial<Record<QuotaAction, string>> {
  const p = useBuildPath()
  const { workspaceId: fromUrl } = useCurrentProject()
  const fallback = useDefaultWorkspaceId()
  const workspaceId = fromUrl || fallback

  return useMemo(
    () =>
      workspaceId
        ? {
            edit_budget: p.build(Path.OrgSettingsBudgets, {
              workspaceId,
            }),
            top_up: p.build(Path.OrgSettingsBilling, { workspaceId }),
          }
        : {},
    [p, workspaceId],
  )
}
