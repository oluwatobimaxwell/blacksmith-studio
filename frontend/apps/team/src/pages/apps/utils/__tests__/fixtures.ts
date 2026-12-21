/** Installations as the API gives them, for the Apps page tests. */
import { BuiltInAppEnum, type AppInstallation } from '@blacksmith/api'

/** What an uploaded app says of itself, as the API gives it. */
export const PROFILE = {
  description: 'Plan the quarter beside the code.',
  release_notes: 'Faster with big projects.',
  author_name: 'Acme Tools',
  author_url: 'https://acme.dev',
  author_logo_url: '',
  logo_url: 'http://abc.apps.localhost/1.2.0/media/logo.png',
  screenshots: [{ url: 'http://abc.apps.localhost/1.2.0/media/timeline.png', caption: 'The quarter' }],
  category: 'Planning',
  license: '',
  website: '',
  support: 'https://acme.dev/help',
  privacy: '',
  terms: 'https://acme.dev/terms',
}

export const installed = (app: string): AppInstallation => ({
  id: app,
  app,
  app_id: `app-${app}`,
  built_in: app as BuiltInAppEnum,
  status: 'active',
  project_selection: 'all',
  projects: [],
  granted: [],
  outside: null,
  added_at: '2026-11-03T10:00:00Z',
  added_by: '',
  versions: [],
  is_own: false,
})

export const uploaded = (app: string, status: AppInstallation['status'] = 'active'): AppInstallation => ({
  id: `installation-${app}`,
  app,
  app_id: `app-${app}`,
  built_in: null,
  status,
  project_selection: 'all',
  projects: [],
  granted: [],
  outside: {
    name: 'Roadmap',
    version: '1.2.0',
    is_reviewed: false,
    permissions: [],
    group: { label: 'Roadmap', hint: 'Plan the quarter', section: 'Work', icon: 'not-a-studio-icon' },
    shows_in: ['chat'],
    screen_url: 'http://abc.apps.localhost/1.2.0/index.html',
    profile: PROFILE,
    released_at: '2026-12-12T10:00:00Z',
    size: 1468006,
    connect: ['api.acme.dev'],
    studio_api: '2026-12',
    tools: [{ name: 'create_roadmap', description: 'Makes a roadmap from the backlog.' }],
    skills: [],
    calls: [],
    composer_cards: [],
    development: null,
    is_behind_on_security: false,
  },
  added_at: '2026-11-03T10:00:00Z',
  added_by: 'Ada',
  versions: [
    { version: '1.2.0', uploaded_at: '2026-12-12T10:00:00Z', uploaded_by: 'Tobi' },
    { version: '1.1.0', uploaded_at: '2026-11-28T10:00:00Z', uploaded_by: 'Tobi' },
  ],
  is_own: true,
})
