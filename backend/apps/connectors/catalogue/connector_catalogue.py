"""`ConnectorCatalogue` — the popular services a workspace can connect without knowing their server's address.

Each address and sign-in scheme is the service's own, from its MCP documentation. A key that does not work is refused
when the connector is added, since its tools are listed first."""

from __future__ import annotations

from apps.connectors.enums import ConnectorAuth
from apps.connectors.exceptions import ConnectorRefused
from apps.connectors.catalogue.catalogue_entry import CatalogueEntry

__all__ = ['ConnectorCatalogue']


class ConnectorCatalogue:
    #: Ready ones first, in the order the add dialog lists them; those that sign in only with OAuth after. GitHub is
    #: not one: every session already has it, as its own developer, through `gh` and the git gate, where a connector
    #: would act as one shared account and push past the gate.
    ENTRIES: tuple[CatalogueEntry, ...] = (
        CatalogueEntry(
            key='linear',
            name='Linear',
            description='Find, create and update issues, projects and comments.',
            url='https://mcp.linear.app/mcp',
            auth=ConnectorAuth.HEADER,
            key_label='Personal API key',
            key_url='https://linear.app/settings/account/security',
            key_hint='A key with only the Read permission keeps agents to reading.',
        ),
        CatalogueEntry(
            key='sentry',
            name='Sentry',
            description='Errors, their stack traces and the releases they appeared in.',
            url='https://mcp.sentry.dev/mcp',
            auth=ConnectorAuth.HEADER,
            value_prefix='Sentry-Bearer ',
            key_label='User auth token',
            key_url='https://sentry.io/settings/account/api/auth-tokens/',
        ),
        CatalogueEntry(
            key='stripe',
            name='Stripe',
            description='Customers, payments, subscriptions and invoices.',
            url='https://mcp.stripe.com',
            auth=ConnectorAuth.HEADER,
            key_label='Restricted key',
            key_url='https://dashboard.stripe.com/apikeys',
            key_hint='A restricted key tagged for agents, with only the access they need. Full secret keys are refused.',
        ),
        CatalogueEntry(
            key='supabase',
            name='Supabase',
            description='Tables, queries, logs and settings of your Supabase projects.',
            url='https://mcp.supabase.com/mcp',
            auth=ConnectorAuth.HEADER,
            key_label='Personal access token',
            key_url='https://supabase.com/dashboard/account/tokens',
        ),
        CatalogueEntry(
            key='context7',
            name='Context7',
            description="Up-to-date documentation and examples for the libraries a project uses.",
            url='https://mcp.context7.com/mcp',
        ),
        CatalogueEntry(
            key='deepwiki',
            name='DeepWiki',
            description='Documentation for any public GitHub repository, and answers about it.',
            url='https://mcp.deepwiki.com/mcp',
            reads_only=('read_wiki_structure', 'read_wiki_contents', 'ask_wiki_question'),
        ),
        CatalogueEntry(
            key='notion', name='Notion', description='Pages, databases and comments.', url='https://mcp.notion.com/mcp',
            auth=ConnectorAuth.OAUTH,
        ),
        CatalogueEntry(
            key='vercel', name='Vercel', description='Deployments, their logs and project settings.', url='https://mcp.vercel.com',
            auth=ConnectorAuth.OAUTH,
        ),
        CatalogueEntry(
            key='atlassian', name='Jira and Confluence', description='Issues, boards and pages.', url='https://mcp.atlassian.com/v1/mcp',
            auth=ConnectorAuth.OAUTH,
        ),
        # Figma's server only lets in apps it has approved.
        CatalogueEntry(key='figma', name='Figma', description='Frames, components and design tokens.', url='', available=False),
    )

    @classmethod
    def get(cls, key: str) -> CatalogueEntry:
        """The entry, if a workspace can connect it now."""
        entry = next((each for each in cls.ENTRIES if each.key == key), None)
        if entry is None:
            raise ConnectorRefused('There is no such service to connect.')
        if not entry.available:
            raise ConnectorRefused(f'{entry.name} cannot be connected yet.')
        return entry
