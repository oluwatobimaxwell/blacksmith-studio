"""`WebhookHandler`: what one kind of payment event does. Each kind is a subclass, listed in `WebhookDispatcher`."""

from __future__ import annotations

from abc import ABC, abstractmethod
from typing import ClassVar

from apps.billing.providers.base import EventKind, NormalizedEvent

__all__ = ['WebhookHandler']


class WebhookHandler(ABC):
    kind: ClassVar[EventKind]

    @abstractmethod
    def handle(self, event: NormalizedEvent) -> None: ...
