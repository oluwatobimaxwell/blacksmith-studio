/**
 * Application Route Paths
 *
 * App-specific paths only. Auth paths live in @blacksmith/auth as `AuthPath`.
 *
 * Project-scoped routes are workspace-prefixed:
 * `/:workspaceId/projects/:projectId/...`. `workspaceId` is
 * `project.organization` — the overloaded `buildPath(path, project, ...)`
 * lifts both ids off a `Project` so call sites don't plumb them by hand.
 * Inside a component, prefer `useBuildPath()` — it defaults to the
 * URL's current workspace / project. Legacy `/[projectId]/...` URLs
 * (already-sent emails, stale bookmarks) hit a compat redirect that
 * resolves the workspace and rewrites the URL.
 */

export enum Path {
  // Workspace-scoped, project not open. The workspace opens on its
  // overview; every other page of it sits beside its projects.
  Overview = '/:workspaceId',
  Projects = '/:workspaceId/projects',
  // A project you are not on, its roster and daily updates over the list.
  ProjectRoster = '/:workspaceId/projects/roster/:orgProjectId',
  Setup = '/:workspaceId/setup',
  Settings = '/settings',
  SettingsAccount = '/settings/account',
  SettingsSecurity = '/settings/security',
  SettingsNotifications = '/settings/notifications',
  SettingsAppearance = '/settings/appearance',
  SettingsIntegrations = '/settings/integrations',
  SettingsDanger = '/settings/danger',
  Help = '/help',
  Notifications = '/notifications',
  // A project is open — `:workspaceId` and `:projectId` are required.
  Project = '/:workspaceId/projects/:projectId',
  // The project's index: opening the project lands here.
  ProjectOverview = '/:workspaceId/projects/:projectId/overview',
  // Any page of a project this app does not have: it opens the project.
  ProjectPageFallback = '/:workspaceId/projects/:projectId/*',
  ProjectSettings = '/:workspaceId/projects/:projectId/settings',
  // The workspace's apps, as a page beside the project's sidebar.
  Apps = '/:workspaceId/projects/:projectId/apps',
  AppDetail = '/:workspaceId/projects/:projectId/apps/:appId',
  ProjectSettingsGeneral = '/:workspaceId/projects/:projectId/settings/general',
  ProjectSettingsGithub = '/:workspaceId/projects/:projectId/settings/github',
  ProjectSettingsCodebaseAccess = '/:workspaceId/projects/:projectId/settings/codebase-access',
  ProjectSettingsConnectors = '/:workspaceId/projects/:projectId/settings/connectors',
  ProjectSettingsSecurity = '/:workspaceId/projects/:projectId/settings/security',
  ProjectSettingsWork = '/:workspaceId/projects/:projectId/settings/work',
  ProjectSettingsDanger = '/:workspaceId/projects/:projectId/settings/danger',
  ProjectSetup = '/:workspaceId/projects/:projectId/setup',
  ProjectNotifications = '/:workspaceId/projects/:projectId/notifications',
  Sprints = '/:workspaceId/projects/:projectId/sprints',
  // Tasks waiting for a sprint, which can be picked up from there.
  Backlog = '/:workspaceId/projects/:projectId/backlog',
  // A Flow project's board: its tickets by stage, each stage against its limit, and what waits on whom.
  FlowBoard = '/:workspaceId/projects/:projectId/board',
  SprintDetail = '/:workspaceId/projects/:projectId/sprints/:sprintId',
  // A ticket's old address, kept for links already sent: it opens the ticket's drawer over its board or sprint.
  TaskDetail = '/:workspaceId/projects/:projectId/sprints/:sprintId/tasks/:taskId',
  ProjectDocs = '/:workspaceId/projects/:projectId/docs',
  ProjectDocDetail = '/:workspaceId/projects/:projectId/docs/:docId',
  ProjectNotes = '/:workspaceId/projects/:projectId/notes',

  // OAuth callback (rendered headless inside a popup window)
  GithubCallback = '/auth/github/callback',
  // Back from signing in to a connector's service (`ConnectorSignIn.redirect_uri` on the backend).
  ConnectorCallback = '/connectors/callback',
  // The apps CLI's sign-in, approved here with the code it shows (`DeveloperSignInBeginView` on the backend).
  DeveloperSignIn = '/developer/sign-in',

  // Org-project invite — landing page reached from an admin's email
  // invite. Public (anonymous-allowed) so an invitee can read the
  // consent screen before signing in.

  // Enrollment invite — landing page reached from the academy's
  // email when a student is enrolled. Public so a fresh invitee can
  // see the screen and create an account before claiming.
  EnrollmentInvite = '/enrollments/invite/:token',

  ProjectSettingsWorkspace = '/:workspaceId/projects/:projectId/settings/workspace',

  ProjectJoin = '/:workspaceId/projects/:projectId/join',
  ProjectSettingsMembers = '/:workspaceId/projects/:projectId/settings/members',
  Organization = '/organization',

  // The pages of running the workspace, beside its projects. Who sees
  // each is decided by capability, in `pages/org/utils/sections.ts`.
  OrgSettings = '/:workspaceId/settings',
  OrgSettingsGeneral = '/:workspaceId/settings/general',
  // Its people, in its settings; a member opens over them.
  OrgMembers = '/:workspaceId/settings/members',
  OrgMemberDetail = '/:workspaceId/settings/members/:memberId',
  // What people do on its projects: the built-in roles and its own.
  OrgSettingsDanger = '/:workspaceId/settings/danger',
  // Remote MCP servers the workspace's agents can call; each project turns them on for itself.
  OrgSettingsConnectors = '/:workspaceId/settings/connectors',
  // The machines its agents work in, shared by all its projects: how full, and freeing one.
  OrgSettingsSandboxes = '/:workspaceId/settings/sandboxes',
  // What the studio's tabs and artifact types come from: the apps installed in the workspace.
  OrgSettingsBilling = '/:workspaceId/settings/billing',
  OrgSettingsBudgets = '/:workspaceId/settings/budgets',
  OrgPermissions = '/:workspaceId/settings/permissions',
  OrgBilling = '/:workspaceId/billing',
  // The members' addresses before they moved into the settings.
  OrgMembersLegacy = '/:workspaceId/members',
  // The org area's addresses before it joined the workspace.
  OrgLegacy = '/:workspaceId/org/*',

  ManagerInvite = '/managers/invite/:token',

  // A ticket's work: sends on to the studio on the chat that worked it, or
  // with the ticket waiting in the composer when none has. Kept so every
  // link to a ticket's studio still lands on its work.
  TaskStudio = '/:workspaceId/projects/:projectId/sprints/:sprintId/tasks/:taskId/studio',
  // The same, on a tab beside the chat.
  TaskStudioView = '/:workspaceId/projects/:projectId/sprints/:sprintId/tasks/:taskId/studio/:view',

  // The sprint plan: a sprint's name, dates, goal and tasks on one
  // page, with the EM beside it to set it up. A route of its own because a
  // draft is not yet a sprint anybody works from.
  SprintStudio = '/:workspaceId/projects/:projectId/sprint-studio/:sprintId',

  // A task written as one page, with the EM beside it: a new one on its
  // sprint, or one already there. Routes rather than overlays because the
  // thread beside it outlives the tab.
  TaskNew = '/:workspaceId/projects/:projectId/sprints/:sprintId/tasks/new',
  TaskEdit = '/:workspaceId/projects/:projectId/sprints/:sprintId/tasks/:taskId/edit',

  ProjectCodebase = '/:workspaceId/projects/:projectId/codebase',
  // A new code chat; the project's own address opens it.
  ProjectStudio = '/:workspaceId/projects/:projectId/new',
  // The codebase studio on one chat, and on a tab beside it.
  ProjectStudioChat = '/:workspaceId/projects/:projectId/studio/:sessionId',
  ProjectStudioChatView = '/:workspaceId/projects/:projectId/studio/:sessionId/:view',
  // A plain chat with the agent, in the studio beside the sidebar; a new one, made on its first message.
  ProjectStudioPlainChat = '/:workspaceId/projects/:projectId/studio/chats/:chatId',
  ProjectStudioPlainChats = '/:workspaceId/projects/:projectId/studio/chats',

  // Infrastructures: where each kind of the project's environments deploys, its servers and what it overrides.
  ProjectInfrastructures = '/:workspaceId/projects/:projectId/infrastructures',

  /** A new account's first workspace, when no invite brought it in. */
  WorkspaceSetup = '/welcome',

  // A document kept in the repository, by its path from the root, read on the Docs page.
  // Security center: a scan that keeps looking for threats, its findings, and their fixes. A prototype for now.
  ProjectSecurity = '/:workspaceId/projects/:projectId/security',
  // blacksmith:path
}

/**
 * Legacy project-scoped shape — `/:projectId/...`. Every entry mirrors
 * a current `Path` member; the router mounts these under a compat
 * redirect that resolves the workspace and Navigate-replaces to the
 * new URL. External links (already-sent emails, stale bookmarks) keep
 * working; new call sites should not build these directly.
 */
export enum LegacyPath {
  Project = '/:projectId',
  ProjectSettings = '/:projectId/settings',
  ProjectSettingsGeneral = '/:projectId/settings/general',
  ProjectSettingsGithub = '/:projectId/settings/github',
  ProjectSettingsCodebaseAccess = '/:projectId/settings/codebase-access',
  ProjectSettingsWork = '/:projectId/settings/work',
  ProjectSettingsDanger = '/:projectId/settings/danger',
  ProjectSettingsWorkspace = '/:projectId/settings/workspace',
  ProjectSettingsMembers = '/:projectId/settings/members',
  ProjectSetup = '/:projectId/setup',
  ProjectNotifications = '/:projectId/notifications',
  Sprints = '/:projectId/sprints',
  SprintDetail = '/:projectId/sprints/:sprintId',
  TaskDetail = '/:projectId/sprints/:sprintId/tasks/:taskId',
  ProjectDocs = '/:projectId/docs',
  ProjectDocDetail = '/:projectId/docs/:docId',
  ProjectNotes = '/:projectId/notes',
  ProjectJoin = '/:projectId/join',
}

/**
 * Duck-typed shape for the project-object overload of `buildPath`.
 * A real `Project` from the API satisfies this — we don't import the
 * full type to keep `paths.ts` free of API-layer deps.
 */
export interface ProjectLike {
  id: string
  organization?: string | null
}

/**
 * Build a path with dynamic parameters replaced. The second argument
 * decides how params get filled:
 *
 *   buildPath(Path.Settings)                     // no params
 *   buildPath(Path.Projects, workspaceId)         // workspace-only
 *   buildPath(Path.Sprints, project)              // project-scoped
 *   buildPath(Path.SprintDetail, project, {sprintId})  // + extras
 *   buildPath(Path.EnrollmentInvite, {token})     // arbitrary dict
 *
 * Inside a React component, prefer `useBuildPath()` — it defaults to
 * the URL's current workspace / project so most calls become a plain
 * `p.build(Path.X)`.
 */
export function buildPath(path: Path | LegacyPath): string
export function buildPath(path: Path | LegacyPath, workspaceId: string): string
export function buildPath(
  path: Path | LegacyPath,
  project: ProjectLike,
  extra?: Record<string, string | undefined>,
): string
export function buildPath(path: Path | LegacyPath, params: Record<string, string | undefined>): string
export function buildPath(
  path: Path | LegacyPath,
  arg?: string | ProjectLike | Record<string, string | undefined>,
  extra?: Record<string, string | undefined>,
): string {
  if (arg === undefined) return path
  if (typeof arg === 'string') {
    return _replace(path, { workspaceId: arg })
  }
  if (isProjectLike(arg)) {
    return _replace(path, {
      workspaceId: String(arg.organization ?? ''),
      projectId: arg.id,
      ...(extra ?? {}),
    })
  }
  return _replace(path, arg)
}

function isProjectLike(value: unknown): value is ProjectLike {
  return (
    typeof value === 'object' &&
    value !== null &&
    'id' in value &&
    'organization' in value &&
    typeof (value as ProjectLike).id === 'string'
  )
}

function _replace(path: string, params: Record<string, string | undefined>): string {
  let result = path
  for (const [key, value] of Object.entries(params)) {
    result = result.replace(`:${key}`, encodeURIComponent(value ?? ''))
  }
  return result
}
