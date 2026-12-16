"""`PinnedHttp` — a request to a connector's service, its address checked and the connection pinned to it."""

from __future__ import annotations

from typing import Any
from urllib.parse import urlsplit

import requests

from utils.pinned_sessions import PinnedSessions

from apps.connectors.services.connector_address import ConnectorAddress

__all__ = ['PinnedHttp']

#: Reaching the server should be quick; a tool can take a while.
TIMEOUT = (10.0, 120.0)


class PinnedHttp:
    """Every request the backend makes for a connector, to its MCP server or to where its members sign in, goes to a
    public address checked first and dialled as checked (`ConnectorAddress`). Redirects are not followed, since they
    could lead anywhere. A connection that fails raises `requests.RequestException` for the caller to word."""

    @staticmethod
    def request(method: str, url: str, *, headers: dict[str, str] | None = None, data: Any = None, timeout: Any = TIMEOUT) -> requests.Response:
        address = ConnectorAddress.check(url)
        # The connection is to the checked address; the server is told which site it is for, as the URL names it.
        pinned = {'Host': urlsplit(url).netloc} if address else {}
        return PinnedSessions.for_address(address).request(
            method, url, headers={**pinned, **(headers or {})}, data=data, timeout=timeout, allow_redirects=False,
        )
