"""`AppScreenshot`: one picture of an outside app on its page, as its manifest names it."""

from dataclasses import dataclass

__all__ = ['AppScreenshot']


@dataclass(frozen=True)
class AppScreenshot:
    #: The image's path in the bundle, under `ui/`.
    path: str
    caption: str
