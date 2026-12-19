"""`AppSkill`: one skill an outside app teaches the agent, as its manifest names it."""

from dataclasses import dataclass

from apps.studio_apps.manifests.app_item import AppItem

__all__ = ['AppSkill']


@dataclass(frozen=True)
class AppSkill(AppItem):
    #: The bundle's Markdown file the agent reads, under `skills/`.
    file: str = ''
