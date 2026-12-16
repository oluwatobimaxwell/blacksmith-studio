"""`ConnectorAddress` — that a connector's server is somewhere it may be, and the address to dial it at."""

from __future__ import annotations

from urllib.parse import urlsplit

from django.conf import settings

from utils.public_address import PublicAddress

from apps.connectors.exceptions import ConnectorRefused

__all__ = ['ConnectorAddress']


class ConnectorAddress:
    """A connector's server must be on the public internet, over HTTPS: an address on our own network would let a
    workspace reach our services or the cloud's metadata through the gateway. Checked before every call, since the
    name can be pointed elsewhere later, and the call is then pinned to the address checked (`PinnedAdapter`), so DNS
    cannot change between the two. Local development may also reach a server on a private address, over either
    scheme: that is all `CONNECTORS_ALLOW_PRIVATE_ADDRESSES` allows."""

    @staticmethod
    def check(url: str) -> str:
        """The address to dial, or '' for a private server development lets the name find for itself."""
        parts = urlsplit(url)
        if parts.scheme not in ('http', 'https') or not parts.hostname:
            raise ConnectorRefused("That isn't a server address.")
        address = PublicAddress.of(parts.hostname)
        if address is not None:
            if parts.scheme != 'https':
                raise ConnectorRefused("A connector's address must start with https://.")
            return address
        if settings.CONNECTORS_ALLOW_PRIVATE_ADDRESSES:
            return ''
        raise ConnectorRefused(f'{parts.hostname} could not be reached on the public internet, so it cannot be connected.')
