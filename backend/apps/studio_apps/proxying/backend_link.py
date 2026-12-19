"""`BackendLink` — how Studio reaches one kind of app backend."""

from __future__ import annotations

from abc import ABC, abstractmethod
from typing import TYPE_CHECKING, ClassVar

from apps.studio_apps.proxying.app_server_answer import AppServerAnswer
from apps.studio_apps.proxying.backend_request import BackendRequest

if TYPE_CHECKING:
    from apps.studio_apps.models import AppBackend

__all__ = ['BackendLink']


class BackendLink(ABC):
    """Answers are cut off past a size, so a talkative backend holds no Studio worker for long. Raises
    `AppServerUnreached` when the backend gives no answer, `AppServerTooLarge` past the size."""

    MAX_BYTES: ClassVar[int] = 5 * 1024 * 1024

    @abstractmethod
    def send(self, backend: AppBackend, request: BackendRequest) -> AppServerAnswer: ...
