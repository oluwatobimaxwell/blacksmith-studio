"""Fixtures for connector tests."""

from __future__ import annotations

from typing import Any

from apps.connectors.enums import ConnectorAuth
from apps.connectors.models import Connector, ProjectConnector

TOOLS = [
    {'name': 'list_issues', 'description': 'Lists issues.', 'read_only': True},
    {'name': 'create_issue', 'description': 'Creates an issue.', 'read_only': False},
]


def seed_connector(organization: Any, *, slug: str = 'linear', tools: list | None = None, **fields: Any) -> Connector:
    return Connector.objects.create(
        organization=organization, name=slug.title(), slug=slug, url='https://mcp.example.com/mcp',
        auth=fields.pop('auth', ConnectorAuth.NONE), tools=TOOLS if tools is None else tools, **fields,
    )


def turn_on(project: Any, connector: Connector) -> None:
    ProjectConnector.objects.create(project=project, connector=connector, is_enabled=True)
