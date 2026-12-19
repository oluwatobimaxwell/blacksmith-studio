"""`AppTool`: one tool an outside app's backend gives, as its manifest names it."""

from dataclasses import dataclass

from apps.studio_apps.manifests.app_item import AppItem

__all__ = ['AppTool']


@dataclass(frozen=True)
class AppTool(AppItem):
    #: Who may call it (`ToolCaller`): the agent, the app's screens, or both.
    callers: tuple[str, ...] = ()
