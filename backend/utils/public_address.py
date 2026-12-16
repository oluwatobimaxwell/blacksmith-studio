"""`PublicAddress` — the one address a name may be reached at, only when every address it resolves to is public."""

from __future__ import annotations

import ipaddress
import socket

__all__ = ['PublicAddress']


class PublicAddress:
    """For anything that calls a URL someone else typed: the name is resolved once, every address it gives is judged,
    and the address returned is the one to dial (with `PinnedAdapter`), so what was judged and what is dialled cannot
    come apart, as DNS pointed somewhere else between the two would make them."""

    @staticmethod
    def of(host: str) -> str | None:
        """One address to dial, or None if the name does not resolve or any address it gives is not public:
        private, loopback, link-local (where cloud metadata services live), reserved or multicast."""
        try:
            infos = socket.getaddrinfo(host, None)
        except socket.gaierror:
            return None
        chosen = None
        for info in infos:
            address = info[4][0]
            try:
                ip = ipaddress.ip_address(address.split('%')[0])
            except ValueError:
                return None
            if not ip.is_global:
                return None
            if chosen is None:
                chosen = address
        return chosen
