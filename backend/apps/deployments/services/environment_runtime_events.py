"""`EnvironmentRuntimeEvents` — a project told when how its environments run changed, after reports from their
servers: what each serves, each branch's for a feature environment, or how many of its servers are online."""

from __future__ import annotations

import hashlib
import json
from collections import defaultdict
from dataclasses import asdict
from typing import Any, Iterable

from apps.machines.models import Machine
from apps.realtime_v2 import RealtimeBus

from apps.deployments.models import DeployTarget
from apps.deployments.services.environment_runtime import EnvironmentRuntime
from apps.deployments.services.environment_servers import EnvironmentServers
from apps.deployments.services.target_deploys import TargetDeploys

__all__ = ['EnvironmentRuntimeEvents']


class EnvironmentRuntimeEvents:
    """Only on a change, and once a project: a server reports every few seconds, and the pages listening read the
    environments again."""

    @classmethod
    def reported(cls, machine_ids: Iterable[Any]) -> None:
        """Servers said what they run, went away, or were found silent: each infrastructure they are on looked at once."""
        infrastructure_ids = set(Machine.objects.filter(pk__in=list(machine_ids), infrastructure__isnull=False).values_list('infrastructure_id', flat=True))
        if not infrastructure_ids:
            return
        targets = (
            DeployTarget.objects.filter(infrastructure_id__in=infrastructure_ids)
            .select_related('setup__project', 'infrastructure').prefetch_related('setup__targets')
        )
        changed: dict[Any, list[str]] = defaultdict(list)
        updated = []
        for target in targets:
            digest = cls.digest(target)
            if digest != target.health_digest:
                target.health_digest = digest
                updated.append(target)
                changed[target.setup.project_id].append(str(target.pk))
        DeployTarget.objects.bulk_update(updated, ['health_digest'])
        for project_id, environments in changed.items():
            RealtimeBus.environment.publish(project_id, 'changed', environments=environments)

    @staticmethod
    def digest(target: DeployTarget) -> str:
        """What its pages show of how it runs, field for field, in a few characters to compare: each branch's runtime
        and its servers."""
        served = sorted(TargetDeploys(target).served(), key=lambda deployment: str(deployment.environment_id))
        servers = EnvironmentServers.of(target)
        shown = {
            'runtime': [asdict(EnvironmentRuntime.of_deployment(each)) for each in served],
            'servers': asdict(servers) if servers else None,
        }
        return hashlib.sha1(json.dumps(shown, sort_keys=True).encode()).hexdigest()
