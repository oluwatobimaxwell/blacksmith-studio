"""`AppCard`: one composer card an outside app adds, as its manifest names it."""

from dataclasses import dataclass

__all__ = ['AppCard']


@dataclass(frozen=True)
class AppCard:
    #: What it is, unique in the app: `milestone`.
    kind: str
    #: What the `+` menu calls it: "Milestone".
    label: str
    icon: str
    #: The screen, under `ui/`, where one is picked.
    ui: str
