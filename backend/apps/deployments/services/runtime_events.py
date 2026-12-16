"""`RuntimeEvents` — what a served deploy runs, pushed to whoever watches it: its containers and its server's state, after
each report from a server near it."""

from __future__ import annotations

from typing import Any

from apps.realtime_v2 import RealtimeBus

from apps.deployments.services.deployment_containers import DeploymentContainers
from apps.deployments.services.environment_runtime_events import EnvironmentRuntimeEvents
from apps.deployments.services.runtime_logs import RuntimeLogs

__all__ = ['RuntimeEvents']


class RuntimeEvents:
    """A deploy's containers only for the deploys being followed: nobody else has them open."""

    @classmethod
    def reported(cls, machine_id: Any, message: Any = None) -> None:
        """A server said what it runs or went away; the environments it serves told too."""
        EnvironmentRuntimeEvents.reported([machine_id])
        cls._followed_near(machine_id)

    @classmethod
    def swept(cls, machine_ids: list) -> None:
        """Servers found silent at once: their environments looked at once for all of them."""
        EnvironmentRuntimeEvents.reported(machine_ids)
        for machine_id in machine_ids:
            cls._followed_near(machine_id)

    @staticmethod
    def _followed_near(machine_id: Any) -> None:
        for deployment in RuntimeLogs.followed_near(machine_id):
            RealtimeBus.runtime.publish(
                deployment.pk, 'ran', containers=DeploymentContainers.of(deployment), **DeploymentContainers.server(deployment),
            )
