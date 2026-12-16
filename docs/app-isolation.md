# App isolation: each workspace lives in one app

Status: built 2026-11-30, not committed.

## Decision

A workspace belongs to exactly one app, by its kind:

- **Team app** (`TEAM_APP_URL`): team workspaces.
- **Main app** (`FRONTEND_URL`): personal, school and hiring workspaces.

A project belongs to the app of its workspace. Neither app ever shows the other app's workspaces, projects, menus or dashboards. A link to the other app's workspace or project opens it in its own app, straight on that page.

## Why

The team app listed every workspace a person was in, so a hiring workspace opened in it with the hiring menu and dashboard. Links picked an app by the wrong thing:

- project links by `Project.is_professional`, which is true for hiring projects, so candidates were sent to the team app;
- workspace invites, manager invites and workspace links always used `FRONTEND_URL`, so team members were sent to the main app.

## Backend

- `OrganizationKind.app` (`WorkspaceApp.TEAM` or `MAIN`) is the one rule.
- `Workspace` (`apps/organizations/workspace/`) wraps an organization: its id, name, kind and app, and every address into it: `url()`, `project_url(project, …)`, `billing_url()`, `team_projects_url()`, `enrollment_invite_url(token)`, `manager_invite_url(token)`. Nothing else builds a link into a workspace.
- `ProjectUrls` keeps the project's page names and builds each on `Workspace.project_url`, so a project's links follow its workspace's kind, not its mode.
- Invite emails, the after-accept link, the emails' footer, workspace links (billing, team digest, jobs), payment returns and program setup all go through `Workspace`. A sender that holds the workspace puts the link in the notification's context, so a handler never reads the workspace again. `Workspace.known(id, kind)` builds a hiring workspace's job links without a read: jobs live nowhere else.
- Account-level links (password reset, settings, help) stay on the main app (`Workspace.main_app_url()`).

## Frontend

- Each app declares its kinds and the other app's URL once (`shared/utils/workspace-app.ts`), given to `WorkspaceAppProvider` at its root (`@blacksmith/common/workspace-app`).
- `useAppWorkspaces` filters `/me` to this app's kinds. `useCurrentWorkspace` and everything built on it (switcher, access gate, default and resume workspace, move-project picker) list only this app's workspaces.
- The access gate: a URL naming a workspace of the other app hands off to the same page on the other app. A page of a project that app does not have opens the project (`ProjectPageFallback`), never a dead end.
- No workspace of this app: its setup page (`WorkspaceSetupRoute`, shared). Setup lists this app's kinds first and the other app's after them; picking one of those continues on the other app's setup, already on that kind (`/welcome?kind=`), which opens even for someone with workspaces there. `needs_workspace_setup` is retired; the apps decide from their own list.
- An invite page holding an invite to the other app's workspace hands off to the same invite there before it is accepted.
- The team app drops what only school and hiring have: programs and work trials, kind labels, the dashboard under the work, the EM interview, calibration and project intro pages, the interview policy setting, and the growth view of a member.

## Meetings

Team projects hold no meetings with their AI team (`OrganizationKind.has_meetings`, asked through `MeetingPolicy`): a team's sprints book no kickoff or retro, kickoff ceremonies are not seeded, and scheduling, starting or joining a meeting is refused (`meetings_not_held`, 400). 1:1 calls are not meetings and stay. The team app has no meetings page.

The team dashboard in the main app and the `team-overview` endpoint were removed: a team's home is its work, in the team app.

## Out of scope

- Moving a project between workspaces of different apps.
- Account settings and notifications inbox, which are per account and stay in both apps.
