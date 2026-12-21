"""`AppCard`: one composer card an outside app adds, as its manifest names it."""

from dataclasses import dataclass

from apps.studio_apps.manifests.app_place import AppPlace

__all__ = ['AppCard']


@dataclass(frozen=True)
class AppCard:
    #: What it is, unique in the app: `milestone`.
    kind: str
    #: What the `+` menu calls it: "Milestone".
    label: str
    icon: str
    #: Where one is picked.
    place: AppPlace
