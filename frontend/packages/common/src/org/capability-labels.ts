import type { RoleCapabilitySlug } from '../queries/organizations'

/**
 * Human labels + descriptions for every role capability on an org. The
 * backend already emits the description on the `CapabilityResult`
 * schema — this map mirrors those for surfaces where the raw payload
 * doesn't reach the FE component (rail entries, permissions summary,
 * "not allowed" pages).
 *
 * When a new capability lands, add its label here — TypeScript
 * enforces exhaustiveness against `RoleCapabilitySlug`. The plan's
 * `plan.*` capabilities say what the workspace has, not what a role
 * may do, so they aren't listed here.
 */
export const ORG_CAPABILITY_LABELS: Record<RoleCapabilitySlug, { label: string; description: string }> = {
  can_manage_conversation: {
    label: 'Channels',
    description: "Archive a project's channels, or clear their history.",
  },
  can_manage_members: {
    label: 'Members',
    description: "Invite, remove, and re-assign the org's members.",
  },
  can_add_projects: {
    label: 'Add projects',
    description: 'Start a project in this workspace, or move one into it.',
  },
  can_manage_team_projects: {
    label: 'Projects',
    description: "Create, link, and unlink the org's projects.",
  },
  can_manage_programs: {
    label: 'Cohorts and work trials',
    description: 'Create and run cohorts and work trials.',
  },
  can_manage_jobs: {
    label: 'Jobs',
    description: 'Post jobs and manage who applies to them.',
  },
  can_manage_apps: {
    label: 'Apps',
    description: 'Install, change, suspend and remove the apps of the workspace.',
  },
  can_manage_machines: {
    label: 'Machines',
    description: "Link, rename and remove the servers the workspace's previews run on.",
  },
  can_manage_project_members: {
    label: 'Project members',
    description: 'Add and remove the people on a project.',
  },
  can_manage_project: {
    label: 'Project settings',
    description:
      'Rename, archive, delete the project, change its mode, change its linked repo, reset setup, and manage the roster.',
  },
  can_view_project: {
    label: 'Project insight',
    description: "Read this project's roster, activity feed, and other member insight.",
  },
  can_manage_managers: {
    label: 'Managers',
    description: 'Invite and remove admins, instructors, and billing contacts.',
  },
  can_manage_org_settings: {
    label: 'General settings',
    description: "Edit the org's general settings (name, slug, identity).",
  },
  can_manage_billing: {
    label: 'Billing',
    description: "View and edit the org's plan, credits, and invoices.",
  },
  can_manage_sprints: {
    label: 'Sprints',
    description: "Plan this project's sprints: open, edit and commit them in the Sprint Studio.",
  },
  can_manage_org_danger: {
    label: 'Danger zone',
    description: 'Rename the slug, transfer ownership, delete the org.',
  },
}

// Issue #16 replaces this copy with the labels the API sends.
