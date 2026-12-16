"""`DeployTargets` — the environments a project's people make, named and typed: added, renamed, retyped and removed;
the one each kind of the project's deploys goes to; and the one place its defaults and an environment's overrides are
put together."""

from __future__ import annotations

from typing import Any

from django.db.models.functions import Lower
from django.utils import timezone

from apps.machines.models import Infrastructure

from apps.deployments.enums import EnvironmentKind
from apps.deployments.errors import DeployRefused
from apps.deployments.models import DeploySetup, DeployTarget, Environment
from apps.deployments.services.deploy_settings import DeploySettings
from apps.deployments.services.target_overrides import RUNNING, TUNING, TargetOverrides

__all__ = ['DeployTargets']


#: As long as an environment's name may be.
NAME_LENGTH = 63


class DeployTargets:
    """A project's deploys of a kind of environment go to the oldest environment of that type; every feature
    environment shares one. Environments are isolated: nothing is copied from one to another, and each holds only what
    is its own."""

    @staticmethod
    def of(setup: DeploySetup, kind: str) -> DeployTarget | None:
        """The one the project's deploys of `kind` go to: the oldest of that type."""
        kind = EnvironmentKind(kind)
        return min((each for each in setup.targets.all() if each.kind == kind), key=lambda each: each.created_at, default=None)

    @classmethod
    def listed(cls, setup: DeploySetup) -> list[DeployTarget]:
        return cls.in_order(setup.targets.all())

    @staticmethod
    def in_order(targets) -> list[DeployTarget]:
        """Production first, then staging, feature and other; the oldest first within each."""
        return sorted(targets, key=lambda each: (EnvironmentKind.rank(each.kind), each.created_at))

    @classmethod
    def create(cls, setup: DeploySetup, *, name: str, kind: str, branch: str = '') -> DeployTarget:
        """Pointed nowhere until an infrastructure is picked for it; deploying `branch`, empty for the default one, unless
        it is a feature environment, which deploys each branch on its own."""
        kind = EnvironmentKind(kind)
        return DeployTarget.objects.create(setup=setup, name=cls._free(setup, name), kind=kind, branch=cls._branch(kind, branch))

    @classmethod
    def change(
        cls, target: DeployTarget, *, name: str | None = None, kind: str | None = None, branch: str | None = None,
    ) -> DeployTarget:
        """Renamed, given another type, or another branch to deploy; an empty branch is the default one."""
        if name is not None:
            target.name = cls._free(target.setup, name, keeping=target)
        if kind is not None:
            target.kind = EnvironmentKind(kind)
        was = target.branch
        target.branch = cls._branch(target.kind, target.branch if branch is None else branch)
        if target.branch != was:
            target.changed_at = timezone.now()
        target.save(update_fields=['name', 'kind', 'branch', 'changed_at', 'updated_at'])
        return target

    @staticmethod
    def _branch(kind: str, branch: str) -> str:
        """What an environment of `kind` keeps as its branch: none for a feature environment, which deploys each branch
        on its own."""
        return '' if kind == EnvironmentKind.FEATURE else branch.strip()

    @classmethod
    def branch_for(cls, setup: DeploySetup, environment: Environment) -> str:
        """The branch a deploy of `environment` takes, empty for the default one: a feature environment's own; else the
        branch its kind's environment in Infrastructures names, then the one set on it before there were any."""
        if environment.kind == EnvironmentKind.FEATURE:
            return environment.branch
        target = cls.of(setup, environment.kind)
        return (target.branch if target is not None else '') or environment.branch

    @staticmethod
    def find(setup: DeploySetup, target_id: Any) -> DeployTarget | None:
        return next((each for each in setup.targets.all() if str(each.pk) == str(target_id)), None)

    @staticmethod
    def named(setup: DeploySetup, text: str) -> DeployTarget | None:
        """By its name, any case, or its id."""
        wanted = text.strip().lower()
        return next((each for each in setup.targets.all() if each.name.lower() == wanted or str(each.pk) == wanted), None)

    @staticmethod
    def describe(target: DeployTarget) -> str:
        """What it is, as a teammate is told: its type, and its branch, or for a feature environment that each branch
        deploys on its own."""
        kind = EnvironmentKind(target.kind)
        if kind == EnvironmentKind.FEATURE:
            return 'a feature environment: each branch deploys on its own, at its own address and ports'
        return f'a {kind.label.lower()} environment deploying branch {target.branch or "the default one"}'

    @classmethod
    def infrastructure(cls, setup: DeploySetup, kind: str) -> Infrastructure | None:
        target = cls.of(setup, kind)
        return target.infrastructure if target is not None else None

    @classmethod
    def point(cls, setup: DeploySetup, kind: str, infrastructure: Infrastructure | None) -> DeployTarget:
        """The project's deploys of `kind` go there from their next: its environment of that type is pointed there, one
        made, named after the type, when it has none."""
        target = cls.of(setup, kind) or cls.create(setup, name=EnvironmentKind(kind).label, kind=kind)
        return cls.aim(target, infrastructure)

    @staticmethod
    def aim(target: DeployTarget, infrastructure: Infrastructure | None) -> DeployTarget:
        """It deploys there from its next deploy, or nowhere; its overrides stay."""
        target.infrastructure = infrastructure
        target.save(update_fields=['infrastructure', 'updated_at'])
        return target

    @classmethod
    def settings(cls, setup: DeploySetup, kind: str) -> DeploySettings:
        return cls.settings_of(setup, cls.of(setup, kind))

    @staticmethod
    def settings_of(setup: DeploySetup, target: DeployTarget | None) -> DeploySettings:
        """The project's defaults with what `target` overrides put over them."""
        overrides = (target.overrides if target is not None else None) or {}
        return DeploySettings(
            compose_file=overrides.get('compose_file') or setup.compose_file,
            compose_files=tuple(overrides.get('compose_files') or ()),
            web_services=tuple(overrides.get('web_services') or setup.web_services or ()),
            tuning={key: overrides[key] for key in TUNING if overrides.get(key) not in (None, {}, [])},
            auto_ports=tuple(overrides.get('auto_ports') or ()),
        )

    @staticmethod
    def override(target: DeployTarget, changes: dict[str, Any]) -> DeployTarget:
        """Each of `changes` set, or put back to the project's default when it is None; noted as changed when it changes
        what its running services only take on a redeploy."""
        before = dict(target.overrides or {})
        overrides = dict(before)
        for key, value in changes.items():
            if value is None:
                overrides.pop(key, None)
            else:
                overrides[key] = TargetOverrides.checked(key, value)
        target.overrides = overrides
        if any(before.get(key) != overrides.get(key) for key in RUNNING):
            target.changed_at = timezone.now()
        target.save(update_fields=['overrides', 'changed_at', 'updated_at'])
        return target

    @staticmethod
    def _free(setup: DeploySetup, name: str, keeping: DeployTarget | None = None) -> str:
        """`name`, trimmed, when no other environment of the project has it, whatever its case."""
        name = name.strip()
        if not name or len(name) > NAME_LENGTH:
            raise DeployRefused(f'Give it a name of up to {NAME_LENGTH} characters.')
        taken = DeployTarget.objects.filter(setup=setup).annotate(lowered=Lower('name')).filter(lowered=name.lower())
        if keeping is not None:
            taken = taken.exclude(pk=keeping.pk)
        if taken.exists():
            raise DeployRefused(f'This project has an environment called {name} already.')
        return name
