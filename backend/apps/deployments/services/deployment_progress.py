"""`DeploymentProgress` — what a server's runner says about a deploy while it runs and when it ends."""

from __future__ import annotations

from typing import Any

from django.db.models import Value
from django.db.models.functions import Concat
from django.utils import timezone

from utils.uuid_text import UuidText

from apps.deployments.enums import DeploymentState
from apps.deployments.models import Deployment
from apps.deployments.services.deploy_events import DeployEvents
from apps.deployments.services.environment_moves import EnvironmentMoves

__all__ = ['DeploymentProgress']

#: The stages a runner says a deploy has reached, in order.
STAGES = ('download', 'build', 'copy', 'start')


class DeploymentProgress:
    """Only a deploy sent to that machine, and still running, takes what its runner says."""

    @classmethod
    def log(cls, machine_id: Any, message: dict) -> None:
        lines = [str(line) for line in message.get('lines') or [] if isinstance(line, str)]
        text = ''.join(f'{line}\n' for line in lines)
        if text and cls._running(machine_id, message).update(log=Concat('log', Value(text))):
            DeployEvents.logged(message['id'], text)

    @classmethod
    def stage(cls, machine_id: Any, message: dict) -> None:
        stage = str(message.get('stage') or '')
        if stage in STAGES and cls._running(machine_id, message).update(
            stage=stage, stage_service=str(message.get('service') or '')[:63], updated_at=timezone.now(),
        ):
            DeployEvents.changed([message['id']])

    @classmethod
    def finish(cls, machine_id: Any, message: dict) -> None:
        """Its end; one that went live takes the environment off the server it ran on before, if another."""
        succeeded = message.get('ok') is True
        running = cls._running(machine_id, message)
        deployment = running.first() if succeeded else None
        ended = running.update(
            state=DeploymentState.SUCCEEDED if succeeded else DeploymentState.FAILED,
            error='' if succeeded else str(message.get('error') or 'The deploy failed.')[:2000],
            finished_at=timezone.now(),
            sealed_instructions='',
            updated_at=timezone.now(),
        )
        if deployment is not None:
            EnvironmentMoves.settled(deployment)
        if ended:
            DeployEvents.changed([message['id']])

    @staticmethod
    def _running(machine_id: Any, message: dict):
        deploy_id = str(message.get('id') or '')
        if not UuidText.is_valid(deploy_id):
            return Deployment.objects.none()
        return Deployment.objects.filter(pk=deploy_id, machine_id=machine_id, state=DeploymentState.RUNNING)
