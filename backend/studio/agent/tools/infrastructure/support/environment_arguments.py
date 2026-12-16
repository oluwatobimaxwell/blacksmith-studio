"""`EnvironmentArguments` — the environment a call is about, by its name or id."""

from __future__ import annotations

from pydantic import Field

from studio.agent.tools.base import ToolArguments

__all__ = ['EnvironmentArguments']


class EnvironmentArguments(ToolArguments):
    environment: str = Field(
        default='',
        description='The environment, by its name or id (see `environments`). Left out: the one the developer is '
        'looking at, else staging.',
    )
