"""`RunnerReason` — the sentence a runner gives for what it could not do, kept as long as it fits where it is kept."""

from __future__ import annotations

__all__ = ['RunnerReason']


class RunnerReason:
    #: The longest kept, on a server, an infrastructure or a service's placement.
    LENGTH = 300

    @classmethod
    def of(cls, message: dict) -> str:
        return str(message.get('error') or '')[:cls.LENGTH]
