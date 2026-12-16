"""`Capability` — what a group of the studio agent's tools lets it do; each is a folder under `studio.agent.tools`."""

from __future__ import annotations

from enum import StrEnum

__all__ = ['Capability']


class Capability(StrEnum):
    PLANNING = 'planning'
    WRITING = 'writing'
    CODE = 'code'
    GITHUB = 'github'
    INFRASTRUCTURE = 'infrastructure'
    SECURITY = 'security'
    KNOWLEDGE = 'knowledge'
    HANDOFF = 'handoff'
