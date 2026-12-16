"""`ConnectorStep` — a tool call to one of the workspace's connectors, as the chat draws it."""

from __future__ import annotations

from typing import Any

__all__ = ['ConnectorStep']


class ConnectorStep:
    """The sidecar marks a call to a connector's tool with the connector's name and logo. Drawn with them and what the
    call was about, rather than as a line about the code; kept on the step, so it reads the same however the
    connector is later renamed."""

    @staticmethod
    def of(event: dict[str, Any]) -> dict[str, str] | None:
        connector = event.get('connector')
        if event.get('kind') != 'tool' or not isinstance(connector, dict):
            return None
        return {
            'name': str(connector.get('title') or ''),
            'catalogue_key': str(connector.get('catalogue_key') or ''),
            'tool': str(event.get('name') or '').rsplit('__', 1)[-1],
            'detail': str(event.get('subject') or ''),
        }
