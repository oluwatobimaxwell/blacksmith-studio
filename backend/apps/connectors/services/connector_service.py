"""`ConnectorService` — adding, changing and removing a workspace's connectors."""

from __future__ import annotations

import re
from typing import Any

from django.db import transaction
from django.utils import timezone

from utils.secret_box import SecretBox
from utils.unique_slug import unique_slug

from apps.connectors.enums import ConnectorAuth, ToolSetting
from apps.connectors.exceptions import ConnectorRefused
from apps.connectors.models import Connector
from apps.connectors.services.connector_address import ConnectorAddress
from apps.connectors.services.mcp_client import McpClient
from apps.connectors.services.tool_catalogue import ToolCatalogue

__all__ = ['ConnectorService']

#: The agent's own MCP server's name (`AppTools.SERVER` in the sidecar), which a connector's tools would be
#: mistaken for.
RESERVED_SLUGS = frozenset({'blacksmith'})


class ConnectorService:
    """A connector is only kept once its server has answered with its tools, so one that cannot be reached, or turns
    the credential down, is refused when it is added rather than failing later in somebody's chat."""

    @transaction.atomic
    def add(self, *, organization: Any, actor: Any, name: str, url: str, auth: str = ConnectorAuth.NONE,
            header_name: str = '', credential: str = '', catalogue_key: str = '', reads_only: tuple[str, ...] = ()) -> Connector:
        """`reads_only`: tools known to only read though the server does not say so, on from the start."""
        ConnectorAddress.check(url)
        connector = Connector(organization=organization, name=name.strip(), url=url.strip(), catalogue_key=catalogue_key)
        self._set_auth(connector, auth, header_name, credential)
        return self._keep(connector, actor=actor, reads_only=reads_only)

    def add_signed_in(self, connector: Connector, *, actor: Any, reads_only: tuple[str, ...] = (), token: str) -> Connector:
        """A connector its members sign in to, kept once its admin's sign-in has listed its tools."""
        ConnectorAddress.check(connector.url)
        connector.auth = ConnectorAuth.OAUTH
        return self._keep(connector, actor=actor, reads_only=reads_only, token=token)

    def _keep(self, connector: Connector, *, actor: Any, reads_only: tuple[str, ...], token: str = '') -> Connector:
        connector.created_by = actor
        connector.slug = self._slug_for(connector.organization, connector.name)
        self._list_tools(connector, token)
        listed = {tool['name'] for tool in connector.tools}
        connector.tool_settings = {tool: ToolSetting.ON for tool in reads_only if tool in listed}
        connector.save()
        return connector

    def add_from_catalogue(self, *, organization: Any, actor: Any, key: str, credential: str = '') -> Connector:
        """A built-in service, its address and sign-in scheme filled in: only its key is asked for, bare."""
        from apps.connectors.catalogue import ConnectorCatalogue

        entry = ConnectorCatalogue.get(key)
        if entry.auth == ConnectorAuth.OAUTH:
            raise ConnectorRefused(f'{entry.name} is added by signing in to it.')
        if entry.auth == ConnectorAuth.HEADER and not credential.strip():
            label = entry.key_label[:1].lower() + entry.key_label[1:]
            raise ConnectorRefused(f'Enter your {entry.name} {label}.')
        return self.add(
            organization=organization, actor=actor, name=entry.name, url=entry.url, auth=entry.auth,
            header_name='Authorization', credential=entry.header_value(credential), catalogue_key=entry.key,
            reads_only=entry.reads_only,
        )

    @transaction.atomic
    def change(self, connector: Connector, *, name: str | None = None, url: str | None = None, auth: str | None = None,
               header_name: str | None = None, credential: str | None = None, is_enabled: bool | None = None) -> Connector:
        """A new address or credential lists the tools again, so a change that breaks the connector is refused."""
        if name is not None:
            connector.name = name.strip()
        reach_changed = False
        if connector.auth == ConnectorAuth.OAUTH and (url is not None and url.strip() != connector.url or auth is not None and auth != connector.auth):
            raise ConnectorRefused('Its members sign in to this server. Remove it and add it again to point it elsewhere.')
        if url is not None and url.strip() != connector.url:
            ConnectorAddress.check(url)
            connector.url, reach_changed = url.strip(), True
        if auth is not None or header_name is not None or credential:
            self._set_auth(
                connector, auth or connector.auth,
                connector.header_name if header_name is None else header_name,
                credential or '', keep_sealed=not credential,
            )
            reach_changed = True
        if reach_changed:
            self._list_tools(connector)
        if is_enabled is not None:
            connector.is_enabled = is_enabled
        connector.save()
        return connector

    def refresh(self, connector: Connector, *, token: str = '') -> Connector:
        """The server's tools listed again, for one it has added since: with `token`, the asker's own, for a
        connector its members sign in to."""
        if connector.auth == ConnectorAuth.OAUTH and not token:
            raise ConnectorRefused(f'Sign in to {connector.name} first, so its tools can be listed.')
        self._list_tools(connector, token)
        connector.save(update_fields=['tools', 'tools_listed_at', 'updated_at'])
        return connector

    def set_tool(self, connector: Connector, tool: str, setting: str) -> Connector:
        if setting not in ToolSetting.values:
            raise ConnectorRefused('A tool is either on or off.')
        if not any(each['name'] == tool for each in connector.tools):
            raise ConnectorRefused(f'{connector.name} has no tool called {tool}.')
        connector.tool_settings = {**connector.tool_settings, tool: setting}
        connector.save(update_fields=['tool_settings', 'updated_at'])
        return connector

    def remove(self, connector: Connector) -> None:
        """Its credential and every project's use of it go with it."""
        connector.delete()

    @staticmethod
    def _set_auth(connector: Connector, auth: str, header_name: str, credential: str, *, keep_sealed: bool = False) -> None:
        if auth not in ConnectorAuth.values:
            raise ConnectorRefused('That is not a way a connector signs in.')
        if auth == ConnectorAuth.OAUTH:
            raise ConnectorRefused('A connector whose members sign in is added by signing in.')
        connector.auth = auth
        if auth == ConnectorAuth.NONE:
            connector.header_name, connector.sealed_credential = '', ''
            return
        header = header_name.strip()
        if not re.fullmatch(r'[A-Za-z0-9-]{1,100}', header):
            raise ConnectorRefused('The header name can only have letters, digits and dashes, such as Authorization.')
        connector.header_name = header
        if not keep_sealed:
            if not credential.strip():
                raise ConnectorRefused('Enter the credential the server expects in that header.')
            connector.sealed_credential = SecretBox.default().seal(credential.strip())

    @staticmethod
    def _list_tools(connector: Connector, token: str = '') -> None:
        connector.tools = ToolCatalogue.kept(McpClient(connector, token=token).list_tools())
        connector.tools_listed_at = timezone.now()

    @staticmethod
    def _slug_for(organization: Any, name: str) -> str:
        """The name as the agent's tools are prefixed with it: lower case, underscores, unique in the workspace."""
        def is_taken(slug: str) -> bool:
            return slug in RESERVED_SLUGS or Connector.objects.filter(organization=organization, slug=slug).exists()

        return unique_slug(name, is_taken=is_taken, fallback='connector', max_length=30, separator='_')
