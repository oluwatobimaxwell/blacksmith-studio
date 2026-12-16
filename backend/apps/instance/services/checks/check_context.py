from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class CheckContext:
    """What a check may need from whoever runs it: the address the browser
    used, when a browser is asking."""

    request_host: str = ''
