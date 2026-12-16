"""The choices a connector's rows take."""

from __future__ import annotations

from django.db import models

__all__ = ['CallOutcome', 'ConnectorAuth', 'ToolSetting']


class ConnectorAuth(models.TextChoices):
    #: The server asks for nothing.
    NONE = 'none', 'None'
    #: One credential sent as a header on every call, shared by everyone who uses the connector.
    HEADER = 'header', 'Shared credential'
    #: Each member signs in with their own account on the service; a chat's agent acts as its owner.
    OAUTH = 'oauth', 'Each member signs in'


class ToolSetting(models.TextChoices):
    #: The agent may call it.
    ON = 'on', 'On'
    #: Hidden from the agent and refused if called.
    OFF = 'off', 'Off'


class CallOutcome(models.TextChoices):
    OK = 'ok', 'Answered'
    #: The server answered with an error, or could not be reached.
    ERROR = 'error', 'Failed'
    #: Turned off, or the connector is no longer on for the project.
    REFUSED = 'refused', 'Refused'
