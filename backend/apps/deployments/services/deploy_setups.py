"""`DeploySetups` — how a project deploys to its workspace's infrastructures, where each kind of environment goes, and
what may change about it."""

from __future__ import annotations

from typing import Any

from apps.machines.models import Infrastructure, Machine
from apps.machines.services import Infrastructures
from apps.projects.models import Project

from apps.deployments.enums import EnvironmentKind
from apps.deployments.errors import DeployRefused
from apps.deployments.models import DeploySetup, DeployTarget
from apps.deployments.services.deploy_targets import DeployTargets
from apps.deployments.services.target_overrides import TargetOverrides

__all__ = ['DeploySetups', 'TARGET_FIELDS']

#: Where each kind of environment deploys, by the name the setup's API gives it.
TARGET_FIELDS = {
    EnvironmentKind.PRODUCTION: 'production_target',
    EnvironmentKind.STAGING: 'staging_target',
    EnvironmentKind.FEATURE: 'feature_target',
}


class DeploySetups:
    @classmethod
    def of(cls, project: Project) -> DeploySetup:
        """Its setup. One with no environments yet takes the project's own infrastructure for every kind, once it has
        exactly one that has joined: the one-server start. Environments made in Infrastructures are pointed one at a
        time, so a project with any is never pointed for them."""
        setup = DeploySetup.objects.prefetch_related('targets__infrastructure').filter(project=project).first()
        if setup is None:
            setup = cls._fresh(DeploySetup.objects.get_or_create(project=project)[0])
        if not setup.targets.all():
            own = list(Infrastructures.usable(project).filter(project=project)[:2])
            if len(own) == 1:
                for kind in EnvironmentKind.deployed():
                    DeployTargets.point(setup, kind, own[0])
                return cls._fresh(setup)
        return setup

    @staticmethod
    def target(setup: DeploySetup, kind: str) -> Infrastructure | None:
        """Where an environment of `kind` deploys."""
        return DeployTargets.infrastructure(setup, kind)

    @classmethod
    def node(cls, project: Project, kind: str) -> Machine | None:
        """The server an environment of `kind` deploys to: its target's node."""
        return Infrastructures.node(cls.target(cls.of(project), kind))

    def update(self, project: Project, **changes: Any) -> DeploySetup:
        """Its defaults changed, checked as a target's overrides are, and each kind named by its `*_target` pointed."""
        setup = self.of(project)
        for kind, field in TARGET_FIELDS.items():
            if field in changes:
                self.point(setup, kind, changes[field])
        defaults = [key for key in ('compose_file', 'web_services') if key in changes]
        for key in defaults:
            setattr(setup, key, TargetOverrides.checked(key, changes[key]))
        if defaults:
            setup.save(update_fields=[*defaults, 'updated_at'])
        return self._fresh(setup)

    @classmethod
    def point(cls, setup: DeploySetup, kind: str, infrastructure_id: Any) -> DeployTarget:
        """Its environments of `kind` deploy to that infrastructure, one it may use, from their next deploy; to none
        given none."""
        return DeployTargets.point(setup, kind, cls._infrastructure(setup.project, infrastructure_id))

    @classmethod
    def aim(cls, target: DeployTarget, infrastructure_id: Any) -> DeployTarget:
        """One environment deploys to that infrastructure, one its project may use, from its next deploy; to none given
        none."""
        return DeployTargets.aim(target, cls._infrastructure(target.setup.project, infrastructure_id))

    @staticmethod
    def _fresh(setup: DeploySetup) -> DeploySetup:
        """Read again, with its targets as they are now."""
        return DeploySetup.objects.prefetch_related('targets__infrastructure').get(pk=setup.pk)

    @staticmethod
    def _infrastructure(project: Project, infrastructure_id: Any) -> Infrastructure | None:
        if not infrastructure_id:
            return None
        infrastructure = Infrastructures.allowed(project).filter(pk=infrastructure_id).prefetch_related(None).first()
        if infrastructure is None:
            raise DeployRefused('That is not one of the infrastructures this project can deploy to.')
        return infrastructure
