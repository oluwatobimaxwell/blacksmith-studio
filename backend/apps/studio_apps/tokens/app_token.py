"""`AppToken` — what a token an app holds says: the installation, the person it acts for, the one project, and whether
it may only read."""

from __future__ import annotations

from dataclasses import dataclass

__all__ = ['AppToken']


@dataclass(frozen=True)
class AppToken:
    installation_id: str
    user_id: int
    project_id: str
    read_only: bool = False
