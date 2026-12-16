"""`PinnedSessions` — one kept `requests` session per address dialled, each pinned to it (`PinnedAdapter`)."""

from __future__ import annotations

import threading

import requests

from utils.pinned_adapter import PinnedAdapter

__all__ = ['PinnedSessions']


class PinnedSessions:
    """So repeated calls to the same checked address reuse their connection instead of a new handshake each. An empty
    address is a session that dials by name, for a server local development reaches that way."""

    _sessions: dict[str, requests.Session] = {}
    _lock = threading.Lock()

    @classmethod
    def for_address(cls, address: str) -> requests.Session:
        with cls._lock:
            session = cls._sessions.get(address)
            if session is None:
                session = requests.Session()
                if address:
                    session.mount('https://', PinnedAdapter(address))
                cls._sessions[address] = session
            return session
