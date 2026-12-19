"""`AppItem`: one tool or skill an outside app adds, as its manifest names it."""

from dataclasses import dataclass

__all__ = ['AppItem']


@dataclass(frozen=True)
class AppItem:
    name: str
    #: What it does, for the app's page.
    description: str
