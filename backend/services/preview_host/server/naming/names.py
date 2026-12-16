"""Every name the host gives the daemon, derived from a ref."""
from __future__ import annotations

__all__ = ['Names']


class Names:
    PREFIX = 'pv-'
    REPOSITORY = 'bsx-preview'

    @staticmethod
    def is_safe(value: str) -> bool:
        return bool(value) and len(value) <= 64 and all(
            c.isalnum() or c in '-_' for c in value
        )

    def __init__(self, ref: str) -> None:
        self.ref = ref

    @property
    def network(self) -> str:
        return f'{self.PREFIX}{self.ref}'

    def addon(self, kind: str) -> str:
        return f'{self.PREFIX}{self.ref}-{kind}'

    def volume(self, kind: str) -> str:
        return f'{self.PREFIX}{self.ref}-{kind}-data'

    def hold(self) -> str:
        """A marker volume: while it exists, a visit does not wake the
        environment. A volume, so it outlives the host process."""
        return f'{self.PREFIX}{self.ref}-held'

    def app(self, service: str, release: str) -> str:
        return f'{self.PREFIX}{self.ref}-{service}-{release[:12]}'

    def router(self, service: str) -> str:
        return f'{self.PREFIX}{self.ref}-{service}'

    def image(self, release: str, target: str) -> str:
        return f'{self.REPOSITORY}/{self.ref}:{release[:12]}-{target}'
