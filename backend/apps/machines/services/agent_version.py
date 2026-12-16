"""`AgentVersion` — whether a linked machine runs the agent this backend speaks to, and what an older one can still do."""

from __future__ import annotations

from services.machine_agent.agent import VERSION

from apps.machines.enums import MachineState
from apps.machines.models import Machine

__all__ = ['AgentVersion']


class AgentVersion:
    CURRENT = VERSION
    #: The oldest agent that still deploys as this backend sends deploys. Raised only when the deploy protocol breaks,
    #: not with every new agent: an older one goes on deploying while it updates.
    DEPLOYS_FROM = 3
    #: The oldest agent that replaces itself when asked; one before this is updated by its command.
    UPDATES_ITSELF_FROM = 4
    #: The oldest agent that runs a command a teammate asked for and the person allowed.
    RUNS_COMMANDS_FROM = 6
    #: The oldest agent that opens a shell in a project's container for a person in the browser.
    OPENS_TERMINALS_FROM = 7
    #: The oldest agent that takes an environment off its server once it has moved to another infrastructure.
    REMOVES_ENVIRONMENTS_FROM = 8
    #: The oldest agent that joins its server into a swarm and deploys across an infrastructure's servers.
    RUNS_SWARM_FROM = 9
    #: The oldest agent that keeps three managers, moves a service with its data to another node, and hands its
    #: infrastructure over to another main.
    MOVES_SERVICES_FROM = 10
    #: The oldest agent that runs a command inside a service's container, on whichever node it runs.
    RUNS_COMMANDS_IN_SERVICES_FROM = 10
    #: The oldest agent that lays a deploy target's Compose files, replicas, resources, rolling updates and health
    #: wait over a project's Compose file.
    TUNES_DEPLOYS_FROM = 11
    #: The oldest agent that opens a deploy target's ports on the server in place of its Compose file's.
    PUBLISHES_PORTS_FROM = 12
    #: The oldest agent that takes a branch down with its data: its volumes and its folder gone with its containers.
    PURGES_ENVIRONMENTS_FROM = 13
    #: The oldest agent that starts a branch's volumes as a copy of staging's.
    COPIES_STAGING_DATA_FROM = 14
    #: The oldest agent that rebuilds a deploy's images from scratch when asked: no build cache, base images pulled.
    REBUILDS_IMAGES_FROM = 15

    @classmethod
    def is_outdated(cls, machine: Machine) -> bool:
        """Joined, and reporting another version than this backend's: shown as needing an update."""
        if machine.state == MachineState.WAITING:
            return False
        return cls._given(machine) != cls.CURRENT

    @classmethod
    def can_deploy(cls, machine: Machine) -> bool:
        return cls._number(machine) >= cls.DEPLOYS_FROM

    @classmethod
    def updates_itself(cls, machine: Machine) -> bool:
        return cls._number(machine) >= cls.UPDATES_ITSELF_FROM

    @classmethod
    def runs_commands(cls, machine: Machine) -> bool:
        return cls._number(machine) >= cls.RUNS_COMMANDS_FROM

    @classmethod
    def opens_terminals(cls, machine: Machine) -> bool:
        return cls._number(machine) >= cls.OPENS_TERMINALS_FROM

    @classmethod
    def removes_environments(cls, machine: Machine) -> bool:
        return cls._number(machine) >= cls.REMOVES_ENVIRONMENTS_FROM

    @classmethod
    def purges_environments(cls, machine: Machine) -> bool:
        return cls._number(machine) >= cls.PURGES_ENVIRONMENTS_FROM

    @classmethod
    def copies_staging_data(cls, machine: Machine) -> bool:
        return cls._number(machine) >= cls.COPIES_STAGING_DATA_FROM

    @classmethod
    def rebuilds_images(cls, machine: Machine) -> bool:
        return cls._number(machine) >= cls.REBUILDS_IMAGES_FROM

    @classmethod
    def reported(cls, machine: Machine) -> bool:
        """Whether its runner has said which version it is: never before it first connects."""
        return cls._given(machine) != ''

    @classmethod
    def runs_swarm(cls, machine: Machine) -> bool:
        return cls._number(machine) >= cls.RUNS_SWARM_FROM

    @classmethod
    def moves_services(cls, machine: Machine) -> bool:
        return cls._number(machine) >= cls.MOVES_SERVICES_FROM

    @classmethod
    def runs_commands_in_services(cls, machine: Machine) -> bool:
        return cls._number(machine) >= cls.RUNS_COMMANDS_IN_SERVICES_FROM

    @classmethod
    def tunes_deploys(cls, machine: Machine) -> bool:
        return cls._number(machine) >= cls.TUNES_DEPLOYS_FROM

    @classmethod
    def publishes_ports(cls, machine: Machine) -> bool:
        return cls._number(machine) >= cls.PUBLISHES_PORTS_FROM

    @staticmethod
    def _number(machine: Machine) -> int:
        """Its agent's version as a number; 0 for one that does not say, or says something else."""
        given = AgentVersion._given(machine)
        return int(given) if given.isdigit() else 0

    @staticmethod
    def _given(machine: Machine) -> str:
        """Its agent's version as its runner last said it; empty before it has."""
        return str((machine.facts or {}).get('agent') or '')
