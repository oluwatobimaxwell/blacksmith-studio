"""`SidecarToken` — what one sandbox's agent answers to."""

from __future__ import annotations

import hashlib
import hmac
from typing import TYPE_CHECKING

from django.conf import settings

if TYPE_CHECKING:
    from apps.sandboxes.models import Sandbox

__all__ = ['SidecarToken']


class SidecarToken:
    """Derived from the sandbox's row with the server's secret rather than
    stored: every worker that reaches the sandbox can work it out again,
    and no sandbox can work out another's, which is the point. Every
    sandbox shares one network, and its agent refuses any caller without it."""

    @staticmethod
    def for_sandbox(sandbox: 'Sandbox') -> str:
        return hmac.new(
            settings.SECRET_KEY.encode(), f'sandbox-sidecar:{sandbox.pk}'.encode(), hashlib.sha256,
        ).hexdigest()
