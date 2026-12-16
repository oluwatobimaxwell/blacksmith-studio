"""`UpstreamClient` — the gate's connections to the model API, kept open."""

from __future__ import annotations

import asyncio
from weakref import WeakKeyDictionary

import httpx

__all__ = ['UpstreamClient']

#: A turn at high effort streams for minutes.
TIMEOUT = httpx.Timeout(30.0, read=600.0, write=60.0)


class UpstreamClient:
    """One client per event loop, so a run's dozens of turns reuse a
    connection instead of each paying for a TLS handshake. Per loop
    rather than per process because a client's pool belongs to the loop
    that opened it."""

    _clients: 'WeakKeyDictionary[asyncio.AbstractEventLoop, httpx.AsyncClient]' = WeakKeyDictionary()

    @classmethod
    def get(cls) -> httpx.AsyncClient:
        loop = asyncio.get_running_loop()
        client = cls._clients.get(loop)
        if client is None or client.is_closed:
            client = cls._clients[loop] = httpx.AsyncClient(timeout=TIMEOUT)
        return client
