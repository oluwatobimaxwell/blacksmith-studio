from django.db import models

__all__ = ['DeployMode', 'MachineState', 'NodeRole']


class MachineState(models.TextChoices):
    #: Linked in the settings; the command has not been run on it yet.
    WAITING = 'waiting', 'Waiting'
    #: Its agent is connected now.
    ONLINE = 'online', 'Online'
    #: It joined once, and its agent is not connected now.
    OFFLINE = 'offline', 'Offline'


class NodeRole(models.TextChoices):
    #: Runs the infrastructure's deploys; its only node is one.
    MANAGER = 'manager', 'Manager'
    #: Runs what a manager places on it.
    WORKER = 'worker', 'Worker'


class DeployMode(models.TextChoices):
    #: One node: `docker compose up` on it.
    COMPOSE = 'compose', 'Compose'
    #: More than one: a Swarm stack across them, deployed on the manager.
    SWARM = 'swarm', 'Swarm'
