"""`WebService` — a service an environment serves on the web, and its port."""

from __future__ import annotations

from studio.agent.tools.base import ToolArguments

__all__ = ['WebService']


class WebService(ToolArguments):
    service: str
    port: int | None = None
