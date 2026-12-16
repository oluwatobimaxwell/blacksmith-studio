"""An environment's secrets, derived rather than stored.

The same seed and environment always give the same values, so an
environment recreated on the host meets the database volume it made.
"""

from __future__ import annotations

import hashlib
import hmac

from apps.previews.models import PreviewEnvironment
from apps.previews.services.preview_config import PreviewConfig

__all__ = ['PreviewSecrets']


class PreviewSecrets:
    PURPOSES = ('postgres', 'app')
    def __init__(self, config: PreviewConfig | None = None) -> None:
        self._seed = (config or PreviewConfig.load()).secret_seed.encode('utf-8')

    def for_environment(self, environment: PreviewEnvironment) -> dict[str, str]:
        """Every secret an environment's recipe uses, by purpose."""
        return {purpose: self.for_purpose(environment, purpose) for purpose in self.PURPOSES}

    def for_purpose(self, environment: PreviewEnvironment, purpose: str) -> str:
        message = f'{environment.ref}:{purpose}'.encode('utf-8')
        return hmac.new(self._seed, message, hashlib.sha256).hexdigest()[:40]
