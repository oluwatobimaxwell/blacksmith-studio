"""`MachineDisk` — a server's disk: what Docker takes up there and what could go, and freeing what a person chose."""

from __future__ import annotations

import uuid
from datetime import datetime, timedelta
from typing import Any

from django.utils import timezone

from apps.machines.enums import MachineState
from apps.machines.errors import MachineRefused
from apps.machines.models import Machine
from apps.machines.services.agent_channel import AgentChannel
from apps.machines.services.machine_events import MachineEvents

__all__ = ['MachineDisk']

#: Past this, a survey or cleanup the runner never answered is no longer waited on.
GIVE_UP_AFTER = timedelta(minutes=15)


class MachineDisk:
    """Kept on the server as one record, `Machine.disk`: the latest survey with each unused volume named for the
    environment it was made for, what the runner is doing now (`surveying`, `cleaning`, or nothing) and since when,
    the last cleanup's result, and why the last ask failed. Each change is pushed to whoever has the server open. Only
    the volumes the latest survey listed can be removed, and the runner checks each again before it does."""

    @classmethod
    def survey(cls, machine: Machine) -> dict:
        cls._ensure_ready(machine)
        return cls._ask(machine, 'surveying', {'type': 'disk_survey'})

    @classmethod
    def clean(cls, machine: Machine, *, containers: bool = False, images: bool = False, build_cache: bool = False, volumes: list[str] | None = None) -> dict:
        cls._ensure_ready(machine)
        volumes = list(dict.fromkeys(volumes or []))
        if not (containers or images or build_cache or volumes):
            raise MachineRefused('Choose what to free first.')
        listed = {volume['name'] for volume in (machine.disk.get('survey') or {}).get('volumes', [])}
        unknown = [name for name in volumes if name not in listed]
        if unknown:
            raise MachineRefused('Look at the disk again: some of those volumes were not in its last survey.')
        return cls._ask(machine, 'cleaning', {
            'type': 'disk_clean', 'containers': containers, 'images': images, 'build_cache': build_cache, 'volumes': volumes,
        })

    @classmethod
    def state(cls, machine: Machine) -> dict:
        """The record as the page reads it: a survey or cleanup the runner never answered is no longer working."""
        disk = dict(machine.disk)
        since = disk.get('since')
        if disk.get('working') and (not since or timezone.now() - datetime.fromisoformat(since) > GIVE_UP_AFTER):
            disk['working'] = ''
        return disk

    @classmethod
    def surveyed(cls, machine_id: Any, message: dict) -> None:
        machine = cls._answered(machine_id, message)
        if machine is not None:
            cls._save(machine, {**machine.disk, **cls._surveyed(machine, message.get('survey')), 'working': '', 'error': ''})

    @classmethod
    def cleaned(cls, machine_id: Any, message: dict) -> None:
        """The result kept, with the disk as the cleanup left it, which the runner reads before it answers: what is
        shown is what is left, in one save."""
        machine = cls._answered(machine_id, message)
        if machine is None:
            return
        result = dict(message.get('result') or {})
        survey = result.pop('survey', None)
        disk = {**machine.disk, 'result': result, 'cleaned_at': timezone.now().isoformat(), 'working': '', 'error': ''}
        cls._save(machine, {**disk, **(cls._surveyed(machine, survey) if survey else {})})

    @classmethod
    def _surveyed(cls, machine: Machine, survey: dict | None) -> dict:
        """A survey as kept: each volume named for its environment, and when it was read."""
        survey = dict(survey or {})
        survey['volumes'] = cls._named(machine, list(survey.get('volumes') or []))
        return {'survey': survey, 'surveyed_at': timezone.now().isoformat()}

    @classmethod
    def failed(cls, machine_id: Any, message: dict) -> None:
        machine = cls._answered(machine_id, message)
        if machine is not None:
            cls._save(machine, {**machine.disk, 'working': '', 'error': str(message.get('reason') or 'The server could not do it.')})

    @classmethod
    def _ask(cls, machine: Machine, working: str, message: dict) -> dict:
        request_id = str(uuid.uuid4())
        cls._save(machine, {**machine.disk, 'working': working, 'request': request_id, 'since': timezone.now().isoformat(), 'error': ''})
        AgentChannel.send(machine.pk, {'type': 'machine.disk', 'message': {**message, 'id': request_id}})
        return cls.state(machine)

    @classmethod
    def _ensure_ready(cls, machine: Machine) -> None:
        if machine.state != MachineState.ONLINE:
            raise MachineRefused(f'{machine.name} is offline, so its disk cannot be read now.')
        if cls.state(machine).get('working'):
            raise MachineRefused(f'{machine.name} is already working on its disk.')

    @staticmethod
    def _answered(machine_id: Any, message: dict) -> Machine | None:
        """The server, when this answers what it was last asked; an older answer is let go."""
        machine = Machine.objects.filter(pk=machine_id).first()
        if machine is None or not message.get('id') or machine.disk.get('request') != message.get('id'):
            return None
        return machine

    @staticmethod
    def _named(machine: Machine, volumes: list[dict]) -> list[dict]:
        """Each volume with the environment it was made for, by its Compose project or stack, where one is known."""
        from apps.deployments.models import Environment

        labels = {volume.get('project') for volume in volumes if volume.get('project')}
        environments = {
            environment.label: environment
            for environment in Environment.objects.filter(label__in=labels, project__organization_id=machine.organization_id).select_related('project')
        }
        named = []
        for volume in volumes:
            environment = environments.get(volume.get('project') or '')
            named.append({
                **volume,
                'environment': f'{environment.project.name} · {environment.get_kind_display()}{" " + environment.branch if environment.branch else ""}' if environment else '',
                'is_taken_down': bool(environment and environment.taken_down_at),
            })
        return sorted(named, key=lambda volume: -(volume.get('size_bytes') or 0))

    @staticmethod
    def _save(machine: Machine, disk: dict) -> None:
        machine.disk = disk
        machine.save(update_fields=['disk', 'updated_at'])
        MachineEvents.disk_changed(machine)
