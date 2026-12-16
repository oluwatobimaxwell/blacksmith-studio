"""`CatalogueEntry` — a popular service's MCP server, ready to connect."""

from __future__ import annotations

from dataclasses import dataclass

from apps.connectors.enums import ConnectorAuth

__all__ = ['CatalogueEntry']


@dataclass(frozen=True)
class CatalogueEntry:
    #: Stable, for the connector made from it: `github`, `linear`.
    key: str
    name: str
    description: str
    url: str
    auth: str = ConnectorAuth.NONE
    #: What goes before the key in the `Authorization` header: `Bearer `, or a service's own scheme such as Sentry's `Sentry-Bearer `.
    value_prefix: str = 'Bearer '
    #: What the key is called where the service makes it, and where that is.
    key_label: str = ''
    key_url: str = ''
    key_hint: str = ''
    #: False for a service that cannot be connected yet, such as one that only lets in apps it has approved.
    available: bool = True
    #: Tools we know only read, though the server does not mark them so: on from the start, like those it does.
    reads_only: tuple[str, ...] = ()

    def header_value(self, key: str) -> str:
        return f'{self.value_prefix}{key.strip()}'
