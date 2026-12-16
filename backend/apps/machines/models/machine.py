"""`Machine` — a machine a workspace has linked, for its previews and deploys to run on: a node of one of its
infrastructures."""

from __future__ import annotations

from django.conf import settings
from django.db import models
from django.db.models import Value

from utils.models import BaseModel

from apps.machines.enums import MachineState, NodeRole
from apps.machines.runner_reason import RunnerReason

__all__ = ['Machine']


class Machine(BaseModel):
    """Linked with a one-time join token carried by the install command; the agent the command installs swaps it
    for a secret of its own, and keeps a connection to us open with it. Only hashes of either are kept."""

    organization = models.ForeignKey('organizations.Organization', on_delete=models.CASCADE, related_name='machines')
    #: The infrastructure it is a node of, whose its owner is too; gone with it.
    infrastructure = models.ForeignKey('machines.Infrastructure', on_delete=models.CASCADE, related_name='nodes')
    role = models.CharField(max_length=16, choices=NodeRole.choices, default=NodeRole.MANAGER)
    #: Why it could not join its infrastructure's swarm, as its runner said; empty once it has.
    swarm_error = models.CharField(max_length=RunnerReason.LENGTH, blank=True, default='')
    name = models.CharField(max_length=80)
    state = models.CharField(max_length=16, choices=MachineState.choices, default=MachineState.WAITING)
    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name='+')

    join_token_hash = models.CharField(max_length=64, blank=True, default='', db_index=True)
    join_expires_at = models.DateTimeField(null=True, blank=True)
    secret_hash = models.CharField(max_length=64, blank=True, default='', db_index=True)

    #: What the machine is, as its agent last said: operating system, kernel, architecture, CPUs, memory, Docker,
    #: its host name and the agent's version.
    facts = models.JSONField(default=dict, blank=True)
    #: What it is using, as its agent last said: load, memory and disk free.
    usage = models.JSONField(default=dict, blank=True)
    #: The containers on it, as its agent last said, each with its group: the preview, Compose project or Swarm stack
    #: it belongs to.
    containers = models.JSONField(default=list, blank=True)
    #: Where its agent's connection comes from: the machine's address on the internet, as we see it.
    public_ip = models.GenericIPAddressField(null=True, blank=True)
    #: Whether we reached it on the ports previews are served on, `{'http': bool, 'https': bool, 'checked_at'}`.
    reach = models.JSONField(default=dict, blank=True)
    joined_at = models.DateTimeField(null=True, blank=True)
    #: Its part of the addresses deployed to it, `<label>.<subdomain>.<MACHINE_DOMAIN>`; given at its first deploy.
    subdomain = models.CharField(max_length=63, unique=True, null=True, blank=True)
    #: The Cloudflare record pointing `*.<subdomain>` at its address, once made.
    dns_record_id = models.CharField(max_length=64, blank=True, default='')
    last_seen_at = models.DateTimeField(null=True, blank=True)
    #: Its disk as the runner last surveyed it, what it is doing about it, and the last cleanup's result
    #: (`MachineDisk`). Empty in the database too, so a server on the code before it still saves.
    disk = models.JSONField(default=dict, db_default=Value({}, output_field=models.JSONField()), blank=True)

    class Meta:
        ordering = ['created_at']
        indexes = [models.Index(fields=['state', 'last_seen_at'])]

    def __str__(self) -> str:
        return f'{self.name} ({self.state})'
