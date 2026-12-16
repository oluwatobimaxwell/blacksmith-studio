"""`RemoteAuth` — a remote's address and its credential, kept apart."""

from __future__ import annotations

import base64
from dataclasses import dataclass, field
from urllib.parse import urlsplit, urlunsplit

__all__ = ['RemoteAuth']


@dataclass(frozen=True)
class RemoteAuth:
    """A remote URL with the credential taken out of it.

    A credential in the URL is a credential in `.git/config`: `clone`
    writes it there as `origin`, and so does `remote set-url`. Every
    checkout is readable by every sandbox through the shared mount, so
    a token left in one is a token any agent can read.

    Split, the address is what git stores, and the credential reaches
    git as an `Authorization` header for that one host, through the
    environment of the one command that needs it. Nothing is written
    to disk, and nothing appears in the command line.
    """

    #: The address, with no credential in it. Safe to store.
    url: str
    #: What the command that talks to the remote is run with.
    env: dict[str, str] = field(default_factory=dict)

    @classmethod
    def split(cls, url: str) -> 'RemoteAuth':
        parts = urlsplit(url)
        if not parts.username:
            return cls(url=url)
        host = parts.hostname or ''
        if parts.port:
            host = f'{host}:{parts.port}'
        secret = f'{parts.username}:{parts.password or ""}'.encode()
        header = f'Authorization: Basic {base64.b64encode(secret).decode()}'
        return cls(
            url=urlunsplit((parts.scheme, host, parts.path, parts.query, parts.fragment)),
            env={
                'GIT_CONFIG_COUNT': '1',
                # For this host only, so a redirect or a submodule on
                # another host is never handed the credential.
                'GIT_CONFIG_KEY_0': f'http.{parts.scheme}://{host}/.extraHeader',
                'GIT_CONFIG_VALUE_0': header,
            },
        )
