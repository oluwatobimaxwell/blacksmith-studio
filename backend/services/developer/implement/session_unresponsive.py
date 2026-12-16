"""`SessionUnresponsive` — the agent's sandbox stopped answering mid-session."""

from __future__ import annotations

__all__ = ['SessionUnresponsive']


class SessionUnresponsive(Exception):
    """A session that promised to say it is there every couple of seconds went silent for far longer: its sandbox has
    stopped, and waiting on would wait out the request's half hour."""
