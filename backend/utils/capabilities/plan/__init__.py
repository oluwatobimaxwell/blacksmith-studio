"""Plan-scoped capabilities: the workspace's standing with billing. Every
plan includes every feature, so the only question left is whether the
workspace may start new work. Importing this package pulls each module
for its `Capabilities.register` side effect.

`PlanCapability` is re-exported so downstream apps can subclass it."""

from .base import PlanCapability
from .can_create import CanCreate

__all__ = ['CanCreate', 'PlanCapability']
