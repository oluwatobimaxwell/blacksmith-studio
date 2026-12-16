"""`Connector` — a remote MCP server a workspace has connected."""

from __future__ import annotations

from django.conf import settings
from django.db import models

from utils.models import BaseModel

from apps.connectors.enums import ConnectorAuth, ToolSetting

__all__ = ['Connector']


class Connector(BaseModel):
    """Added once by a workspace admin; each project turns it on for itself (`ProjectConnector`). The agent never sees
    its address or credential: it reaches the server through the gateway, under its run's grant."""

    organization = models.ForeignKey('organizations.Organization', on_delete=models.CASCADE, related_name='connectors')
    name = models.CharField(max_length=60)
    #: What its tools are prefixed with for the agent (`linear__create_issue`): letters, digits and underscores.
    slug = models.SlugField(max_length=40)
    url = models.URLField(max_length=500)
    #: The built-in service it was made from (`ConnectorCatalogue`), or blank for a server a workspace typed in.
    catalogue_key = models.CharField(max_length=40, blank=True, default='')
    auth = models.CharField(max_length=16, choices=ConnectorAuth.choices, default=ConnectorAuth.NONE)
    #: The header a shared credential is sent in, such as `Authorization`.
    header_name = models.CharField(max_length=100, blank=True, default='')
    #: The shared credential, sealed (`SecretBox`). Never sent to the browser or the sandbox.
    sealed_credential = models.TextField(blank=True, default='')
    #: How members sign in, for `OAUTH`: the service's `authorize_url` and `token_url`, our `client_id` there, the
    #: `scope` and `resource` asked for, and how the client proves itself (`token_auth`).
    oauth = models.JSONField(default=dict, blank=True)
    #: The client's secret at the service, sealed, when it gave one.
    sealed_client_secret = models.TextField(blank=True, default='')
    #: The server's tools as last listed: `[{name, description, read_only, input_schema}]`.
    tools = models.JSONField(default=list, blank=True)
    #: Each tool's setting by name; a tool not here takes its default (`setting_of`).
    tool_settings = models.JSONField(default=dict, blank=True)
    tools_listed_at = models.DateTimeField(null=True, blank=True)
    #: Off stops every call at once, mid-chat included.
    is_enabled = models.BooleanField(default=True)
    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, related_name='+')

    class Meta:
        ordering = ['name']
        constraints = [models.UniqueConstraint(fields=['organization', 'slug'], name='connector_slug_per_workspace')]

    def __str__(self) -> str:
        return f'{self.name} ({self.organization_id})'

    def tools_on(self) -> int:
        """How many of its tools the agent may call."""
        return sum(1 for tool in self.tools if self.setting_of(tool['name']) == ToolSetting.ON)

    def read_only_tools(self) -> list[str]:
        """The tools its server marks read-only, which the agent may call while it plans."""
        return [tool['name'] for tool in self.tools if tool.get('read_only') and tool.get('name')]

    def setting_of(self, tool: str) -> str:
        """The tool's setting: what was chosen, else on for a read-only tool and off for any other."""
        chosen = self.tool_settings.get(tool)
        if chosen in ToolSetting.values:
            return chosen
        read_only = next((each.get('read_only') for each in self.tools if each.get('name') == tool), False)
        return ToolSetting.ON if read_only else ToolSetting.OFF
