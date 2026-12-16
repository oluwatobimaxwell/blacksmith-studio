"""`Starter`: what to write into an empty repository."""

from __future__ import annotations

from dataclasses import dataclass

from apps.scaffolds.definition import ScaffoldDefinition

__all__ = ['Starter']


@dataclass(frozen=True)
class Starter:
    definition: ScaffoldDefinition
    #: What the README opens with, above the part about the code. Blank leaves that part on its own.
    readme: str = ''
