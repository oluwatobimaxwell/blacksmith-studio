import type { CatalogueEntry, Connector, ConnectorTool, ProjectConnector } from '@blacksmith/api'

const entry = (
  key: string,
  name: string,
  description: string,
  url: string,
  auth: CatalogueEntry['auth'],
  key_label = '',
  key_url = '',
  key_hint = '',
  available = true,
): CatalogueEntry => ({ key, name, description, url, auth, key_label, key_url, key_hint, available })

/** The services a workspace can connect, as the backend's catalogue lists them. */
export const CONNECTOR_CATALOGUE: CatalogueEntry[] = [
  entry(
    'linear',
    'Linear',
    'Find, create and update issues, projects and comments.',
    'https://mcp.linear.app/mcp',
    'header',
    'Personal API key',
    'https://linear.app/settings/account/security',
    'A key with only the Read permission keeps agents to reading.',
  ),
  entry(
    'sentry',
    'Sentry',
    'Errors, their stack traces and the releases they appeared in.',
    'https://mcp.sentry.dev/mcp',
    'header',
    'User auth token',
    'https://sentry.io/settings/account/api/auth-tokens/',
  ),
  entry(
    'stripe',
    'Stripe',
    'Customers, payments, subscriptions and invoices.',
    'https://mcp.stripe.com',
    'header',
    'Restricted key',
    'https://dashboard.stripe.com/apikeys',
    'A restricted key tagged for agents, with only the access they need. Full secret keys are refused.',
  ),
  entry(
    'supabase',
    'Supabase',
    'Tables, queries, logs and settings of your Supabase projects.',
    'https://mcp.supabase.com/mcp',
    'header',
    'Personal access token',
    'https://supabase.com/dashboard/account/tokens',
  ),
  entry(
    'context7',
    'Context7',
    'Up-to-date documentation and examples for the libraries a project uses.',
    'https://mcp.context7.com/mcp',
    'none',
  ),
  entry(
    'deepwiki',
    'DeepWiki',
    'Documentation for any public GitHub repository, and answers about it.',
    'https://mcp.deepwiki.com/mcp',
    'none',
  ),
  entry('notion', 'Notion', 'Pages, databases and comments.', 'https://mcp.notion.com/mcp', 'oauth'),
  entry('vercel', 'Vercel', 'Deployments, their logs and project settings.', 'https://mcp.vercel.com', 'oauth'),
  entry('atlassian', 'Jira and Confluence', 'Issues, boards and pages.', 'https://mcp.atlassian.com/v1/mcp', 'oauth'),
  entry('figma', 'Figma', 'Frames, components and design tokens.', '', 'none', '', '', '', false),
]

const tool = (name: string, description: string, readOnly = true): ConnectorTool => ({
  name,
  description,
  read_only: readOnly,
  setting: readOnly ? 'on' : 'off',
})

const TOOLS: Record<string, ConnectorTool[]> = {
  sentry: [
    tool('find_issues', 'Search the issues in a project.'),
    tool('get_issue_details', 'Read one issue with its stack trace.'),
    tool('find_releases', 'List the releases of a project.'),
    tool('update_issue', 'Resolve, ignore or assign an issue.', false),
  ],
  stripe: [
    tool('list_customers', 'List customers.'),
    tool('list_payment_intents', 'List payments and how they stand.'),
    tool('retrieve_balance', "Read the account's balance."),
    tool('create_refund', 'Refund a payment.', false),
  ],
  context7: [
    tool('resolve-library-id', 'Find a library by name.'),
    tool('get-library-docs', "Read a library's documentation."),
  ],
  notion: [
    tool('search', 'Search pages and databases.'),
    tool('fetch', 'Read a page.'),
    tool('create-pages', 'Write a page.', false),
  ],
}

interface ConnectorSpec {
  id: string
  key: string
  name: string
  enabled?: boolean
  connected?: boolean
}

function connector({ id, key, name, enabled = true, connected = true }: ConnectorSpec): Connector {
  const listed = CONNECTOR_CATALOGUE.find((each) => each.key === key)!
  return {
    id,
    name,
    slug: key,
    url: listed.url,
    catalogue_key: key,
    auth: listed.auth,
    header_name: listed.auth === 'header' ? 'Authorization' : '',
    has_credential: listed.auth === 'header',
    is_connected: connected,
    tools: TOOLS[key] ?? [],
    tools_listed_at: '2026-11-28T10:00:00Z',
    is_enabled: enabled,
    created_at: '2026-11-20T10:00:00Z',
  }
}

/** What Ledger's workspace has connected: Sentry and Stripe on a shared key each, Context7 open, Notion that each
 *  person signs in to. */
export const LEDGER_CONNECTORS: Connector[] = [
  connector({ id: 'conn-sentry', key: 'sentry', name: 'Sentry' }),
  connector({ id: 'conn-stripe', key: 'stripe', name: 'Stripe (test mode, read only)' }),
  connector({ id: 'conn-context7', key: 'context7', name: 'Context7' }),
  connector({ id: 'conn-notion', key: 'notion', name: 'Notion', connected: false }),
]

/** The same, as Ledger's project settings list them: on here, but Stripe, and Notion waiting for the reader to sign in. */
export const LEDGER_PROJECT_CONNECTORS: ProjectConnector[] = LEDGER_CONNECTORS.map((each) => ({
  id: each.id,
  name: each.name,
  slug: each.slug,
  catalogue_key: each.catalogue_key,
  url: each.url,
  auth: each.auth,
  is_connected: each.is_connected,
  tools_on: each.tools.filter((one) => one.setting === 'on').length,
  tools_total: each.tools.length,
  workspace_enabled: each.is_enabled,
  is_enabled: each.slug !== 'stripe',
}))
