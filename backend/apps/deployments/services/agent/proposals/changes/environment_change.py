"""`EnvironmentChange` — adding an environment to the project, or renaming or retyping one; never removing one."""

from __future__ import annotations

from typing import Any

from apps.projects.models import Project

from apps.deployments.enums import EnvironmentKind, ProposalChangeKind
from apps.deployments.services.agent_environments import AgentEnvironments
from apps.deployments.services.agent.proposals.changes.proposal_change import ProposalChange

__all__ = ['EnvironmentChange']


class EnvironmentChange(ProposalChange):
    def __init__(self, kind: str) -> None:
        self.kind = kind

    @property
    def adds(self) -> bool:
        return self.kind == ProposalChangeKind.ADD_ENVIRONMENT

    def prepared(self, project: Project, branch: str, args: dict[str, Any]) -> dict[str, Any]:
        name, kind, new_name = self.text(args, 'name', 80), self.text(args, 'type', 16), self.text(args, 'new_name', 80)
        if not name:
            raise self.refused('Give the environment, as `name`.')
        if kind and kind not in EnvironmentKind.values:
            raise self.refused(f'`type` is one of {", ".join(EnvironmentKind.values)}.')
        if self.adds:
            if not kind:
                raise self.refused('Give its type, as `type`.')
            return {'kind': self.kind, 'name': name, 'type': kind, 'summary': f'Add a {kind} environment called {name}'}
        what = ', '.join(part for part in (f'rename it {new_name}' if new_name else '', f'make it {kind}' if kind else '') if part)
        if not what:
            raise self.refused('Give `new_name`, `type` or both.')
        return {'kind': self.kind, 'name': name, 'new_name': new_name, 'type': kind, 'summary': f'{name}: {what}'}

    def make(self, project: Project, user: Any, change: dict[str, Any]) -> tuple[str, Any]:
        environments = AgentEnvironments(project)
        if self.adds:
            text, status = environments.add(change['name'], change['type'])
        else:
            text, status = environments.change(change['name'], new_name=change['new_name'], kind=change['type'])
        if status >= 400:
            raise self.refused(text)
        return text, None
