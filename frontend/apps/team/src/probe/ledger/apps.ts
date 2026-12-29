import type { AppInstallation, ProjectApp } from '@blacksmith/api'

interface Sample {
  app: string
  name: string
  hint: string
  category: string
  icon: string
  description: string
  status?: AppInstallation['status']
}

/** One app Ledger's workspace added, with only what the Apps page reads filled in. */
function installation({ app, name, hint, category, icon, description, status = 'active' }: Sample): AppInstallation {
  return {
    id: `inst-${app}`,
    app,
    app_id: app,
    built_in: null,
    status,
    project_selection: 'all',
    projects: [],
    granted: [],
    added_at: '2026-11-20T10:00:00Z',
    added_by: 'Amara Okafor',
    versions: [],
    is_own: false,
    outside: {
      name,
      version: '1.2.0',
      is_reviewed: true,
      group: { label: name, hint, section: 'tools', icon },
      shows_in: [],
      screen_url: '',
      profile: {
        description,
        release_notes: '',
        author_name: 'Ledger',
        author_url: '',
        author_logo_url: '',
        logo_url: '',
        screenshots: [],
        category,
      },
      released_at: '2026-11-18T10:00:00Z',
      size: 120_000,
      connect: [],
      studio_api: '1',
      tools: [],
      skills: [],
      permissions: [],
      calls: [],
      composer_cards: [],
      development: null,
      is_behind_on_security: false,
    },
  } as unknown as AppInstallation
}

/** The apps Ledger's workspace added. */
export const LEDGER_APPS: AppInstallation[] = [
  installation({
    app: 'invoice-preview',
    name: 'Invoice preview',
    hint: 'See an invoice as a client will, from any branch',
    category: 'Design',
    icon: 'monitor-smartphone',
    description: 'Renders invoices from the branch a chat works on.',
  }),
  installation({
    app: 'stripe-events',
    name: 'Stripe events',
    hint: 'Replay a Stripe webhook against a preview',
    category: 'Testing',
    icon: 'flask',
    description: 'Sends recorded Stripe events to a preview.',
  }),
  installation({
    app: 'release-notes',
    name: 'Release notes',
    hint: 'Write the notes for what just shipped',
    category: 'Writing',
    icon: 'list-todo',
    description: 'Drafts release notes from merged pull requests.',
  }),
  installation({
    app: 'uptime',
    name: 'Uptime',
    hint: 'How the client portal answered this week',
    category: 'Operations',
    icon: 'server',
    description: 'Checks the client portal every minute.',
    status: 'suspended',
  }),
]

/** The ones on for Ledger, as its chats offer them. */
export const LEDGER_PROJECT_APPS = LEDGER_APPS.filter((one) => one.status === 'active').map(
  ({ id, app, outside }) => ({ id, app, outside }) as ProjectApp,
)
