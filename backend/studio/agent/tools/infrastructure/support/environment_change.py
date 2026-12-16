"""`EnvironmentChange` — one change in a proposal to the project's environments."""

from __future__ import annotations

from pydantic import Field

from apps.deployments.enums import EnvironmentKind, ProposalChangeKind

from studio.agent.tools.base import ToolArguments
from studio.agent.tools.infrastructure.support.web_service import WebService

__all__ = ['EnvironmentChange']


class EnvironmentChange(ToolArguments):
    kind: ProposalChangeKind
    environment: str | None = Field(
        default=None,
        description='use_server: the environment whose servers to use. Variables: the environment, else staging.',
    )
    key: str | None = Field(default=None, description='Its name, such as `LOG_LEVEL`.')
    value: str | None = None
    shared: bool | None = Field(
        default=None,
        description="True for the variable shared with every environment; false or left out for the environment's own.",
    )
    name: str | None = Field(default=None, description='add or change an environment: its name.')
    new_name: str | None = None
    type: EnvironmentKind | None = Field(default=None, description="An environment's type.")
    rebuild: bool | None = None
    compose_file: str | None = Field(
        default=None, description='build_settings: the Compose file feature environments deploy, from the repository root.',
    )
    web_services: list[WebService] | None = Field(
        default=None,
        description='build_settings: the services served on the web, each with its port; the port read from the Compose '
        'file when left out.',
    )
