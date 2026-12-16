import { useMemo } from 'react'
import { useParams } from 'react-router-dom'
import { useMe } from '../queries/auth'
import { isInApp, useWorkspaceApp } from '../workspace-app'

export interface Workspace {
  id: string
  name: string
  /** What it's for: `personal`, `team`, `school` or `hiring`. */
  kind?: string
  /** The workspace makes the EM interview compulsory. Here, not only
   *  on the workspace's own record, because its members cannot read
   *  that one. */
  interviewRequired?: boolean
  /** Their manager role here (`owner`, `admin`, `instructor`,
   *  `billing`), or none when they only work here. */
  role?: string
  /** Enrolled to work here, whether or not they also manage it. */
  isMember: boolean
}

interface CurrentWorkspaceResult {
  /** Workspace id read from the URL. Undefined on routes with no
   *  `:workspaceId` segment (a root redirect resolves that before
   *  callers land here). */
  workspaceId: string | undefined
  /** The workspaces of this app the caller can reach — every one they
   *  manage or are enrolled in. Empty while `useMe()` is pending. */
  workspaces: Workspace[]
  /** The workspace whose id matches the URL, when it is this app's.
   *  Undefined until `useMe()` resolves. */
  workspace: Workspace | undefined
  /** The workspace the URL names when it is theirs but lives in the
   *  other app, where it has to open instead. */
  elsewhere: Workspace | undefined
  isLoading: boolean
}

/**
 * Bridges the URL's `:workspaceId` param to the workspace list from
 * `useMe`. The active workspace lives in the URL — no localStorage,
 * no `?workspace=` mirror — so links stay shareable and multiple
 * tabs stay independent.
 */
export function useCurrentWorkspace(): CurrentWorkspaceResult {
  const { workspaceId } = useParams<{ workspaceId: string }>()
  const { all, workspaces, isLoading } = useAppWorkspaces()
  const workspace = workspaces.find((w) => w.id === workspaceId)

  return {
    workspaceId,
    workspaces,
    workspace,
    elsewhere: workspace ? undefined : all.find((w) => w.id === workspaceId),
    isLoading,
  }
}

/**
 * Best default when no workspace is in the URL yet — the first of this
 * app's workspaces they manage, else the first they are enrolled in. Empty string when the user record hasn't loaded
 * (callers should hold rendering until it does).
 */
export function useDefaultWorkspaceId(): string {
  return useAppWorkspaces().workspaces[0]?.id ?? ''
}

/** Every workspace the caller can reach (`all`), and those of them this
 *  app is used for (`workspaces`): the only ones it shows. */
export function useAppWorkspaces() {
  const meQuery = useMe()
  const app = useWorkspaceApp()
  const all = useMemo<Workspace[]>(() => buildWorkspaces(meQuery.data), [meQuery.data])
  const workspaces = useMemo(() => all.filter((w) => isInApp(app, w.kind)), [all, app])
  return { all, workspaces, isLoading: meQuery.isPending }
}

/** Every workspace in `/me`, of either app: read only through `useAppWorkspaces`, which keeps this app's. */
function buildWorkspaces(user: ReturnType<typeof useMe>['data']): Workspace[] {
  if (!user) return []
  const managed = (user.workspaces ?? []) as Array<{
    id: string
    name: string
    kind?: string
    role?: string
    interview_required?: boolean
  }>
  const enrollments = (user.apprentice_enrollments ?? []) as Array<{
    id: string
    name: string
    kind?: string
    interview_required?: boolean
  }>
  const enrolled = new Set(enrollments.map((e) => e.id))
  const out: Workspace[] = managed.map((w) => ({
    id: w.id,
    name: w.name,
    kind: w.kind,
    role: w.role,
    interviewRequired: w.interview_required,
    isMember: enrolled.has(w.id),
  }))
  for (const e of enrollments) {
    // A workspace they manage is listed once, from `workspaces`.
    if (!out.some((w) => w.id === e.id)) {
      out.push({ id: e.id, name: e.name, kind: e.kind, interviewRequired: e.interview_required, isMember: true })
    }
  }
  return out
}
