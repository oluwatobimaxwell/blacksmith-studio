from __future__ import annotations

from dataclasses import dataclass

__all__ = ['PreviewLink']


@dataclass(frozen=True)
class PreviewLink:
    """A public address of a preview, named for people."""

    kind: str
    label: str
    url: str
    #: Worth opening in a browser. A backend's base address is for API
    #: clients to build on, and answers nothing of its own.
    is_page: bool = True
