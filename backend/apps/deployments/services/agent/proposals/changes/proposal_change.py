"""`ProposalChange` — one kind of change the agent may propose: checked and put in words when proposed, checked again
for the person confirming it, then made."""

from __future__ import annotations

from types import SimpleNamespace
from typing import Any, ClassVar

from apps.projects.models import Project
from utils.capabilities import Capabilities

from apps.deployments.errors import DeployRefused

__all__ = ['ProposalChange']


class ProposalChange:
    """`prepared` never trusts what the agent sent beyond the arguments it reads, and returns the change as stored:
    ids resolved here, from the project, with its summary. `may_make` is asked again for whoever confirms."""

    kind: ClassVar[str]
    #: The capability whoever confirms needs, checked against the project.
    capability: ClassVar[str] = 'can_manage_project_environment'

    def prepared(self, project: Project, branch: str, args: dict[str, Any]) -> dict[str, Any]:
        raise NotImplementedError

    def may_make(self, user: Any, project: Project, change: dict[str, Any]) -> bool:
        return user is not None and Capabilities(SimpleNamespace(user=user)).allows(self.capability, project=project)

    def make(self, project: Project, user: Any, change: dict[str, Any]) -> tuple[str, Any]:
        """What was done in words, and the deploy it started, if it started one. `DeployRefused` when it could not be."""
        raise NotImplementedError

    @staticmethod
    def text(args: dict[str, Any], name: str, longest: int = 200) -> str:
        return str(args.get(name) or '').strip()[:longest]

    @staticmethod
    def refused(words: str) -> DeployRefused:
        return DeployRefused(words)
