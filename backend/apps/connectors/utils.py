"""Small helpers the connector views share."""

from __future__ import annotations


__all__ = ['gateway_url']


def gateway_url(token: str, slug: str) -> str:
    """Where the agent reaches one connector, under its run's grant."""
    from apps.sandboxes.services.git_gate import GitGrants

    return f'{GitGrants.agent_tools_url_for(token)}/connectors/{slug}/mcp'
