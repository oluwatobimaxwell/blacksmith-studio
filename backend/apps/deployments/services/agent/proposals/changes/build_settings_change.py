"""`BuildSettingsChange` — how feature environments build and start: the Compose file they deploy and the services
served on the web with their ports, kept on the feature environment alone so staging and production never change."""

from __future__ import annotations

from typing import Any

from apps.projects.models import Project

from apps.deployments.enums import EnvironmentKind, ProposalChangeKind
from apps.deployments.errors import DeployRefused
from apps.deployments.services.deploy_setups import DeploySetups
from apps.deployments.services.deploy_targets import DeployTargets
from apps.deployments.services.target_overrides import TargetOverrides
from apps.deployments.services.agent.proposals.changes.proposal_change import ProposalChange

__all__ = ['BuildSettingsChange']

#: What it sets, of a feature environment's overrides.
SETTINGS = ('compose_file', 'web_services')


class BuildSettingsChange(ProposalChange):
    kind = ProposalChangeKind.BUILD_SETTINGS

    def prepared(self, project: Project, branch: str, args: dict[str, Any]) -> dict[str, Any]:
        settings = {key: args[key] for key in SETTINGS if args.get(key) not in (None, '', [])}
        if not settings:
            raise self.refused('Give `compose_file`, `web_services` or both.')
        try:
            checked = {key: TargetOverrides.checked(key, value) for key, value in settings.items()}
        except DeployRefused as refused:
            raise self.refused(str(refused)) from refused
        return {'kind': self.kind, **checked, 'summary': self._summary(checked)}

    def make(self, project: Project, user: Any, change: dict[str, Any]) -> tuple[str, Any]:
        setup = DeploySetups.of(project)
        target = DeployTargets.of(setup, EnvironmentKind.FEATURE) or DeployTargets.point(setup, EnvironmentKind.FEATURE, None)
        DeployTargets.override(target, {key: change[key] for key in SETTINGS if key in change})
        return f'{self._summary(change)}. Each branch takes it on its next deploy.', None

    @staticmethod
    def _summary(settings: dict[str, Any]) -> str:
        parts = []
        if settings.get('compose_file'):
            parts.append(f"deploy {settings['compose_file']}")
        if settings.get('web_services'):
            served = ', '.join(each['service'] + (f" on port {each['port']}" if each.get('port') else '') for each in settings['web_services'])
            parts.append(f'serve {served} on the web')
        return 'Feature environments ' + ' and '.join(parts)
