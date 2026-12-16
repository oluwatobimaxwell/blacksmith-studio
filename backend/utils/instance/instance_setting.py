from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class InstanceSetting:
    """One value an instance can be given, by environment or by the setup
    wizard. `name` is its environment variable, and its Django setting where
    one exists, whose value is the default."""

    name: str
    secret: bool = False
