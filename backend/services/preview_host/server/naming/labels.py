"""The labels that mark what the preview host owns, and on what."""
from __future__ import annotations

__all__ = ['Labels']


class Labels:
    OWNER = 'blacksmith.preview'
    OWNER_VALUE = 'env'
    REF = 'blacksmith.preview.ref'
    HOST = 'blacksmith.preview.host'
    RELEASE = 'blacksmith.preview.release'
    SERVICE = 'blacksmith.preview.service'
    ROLE = 'blacksmith.preview.role'
    #: Where a service listens on the environment's network, and the
    #: paths the edge sends it, for reporting.
    PORT = 'blacksmith.preview.port'
    PATHS = 'blacksmith.preview.paths'
    #: What people call a service, and what kind of thing it is.
    LABEL = 'blacksmith.preview.label'
    KIND = 'blacksmith.preview.kind'

    APP = 'app'
    ADDON = 'addon'
    IMAGE = 'image'

    @classmethod
    def owned(cls, **wanted: str) -> dict[str, list[str]]:
        """A daemon label filter for what this host owns, narrowed by
        `ref`, `role`, `host` or `release`."""
        names = {'ref': cls.REF, 'role': cls.ROLE, 'host': cls.HOST, 'release': cls.RELEASE}
        pairs = [f'{cls.OWNER}={cls.OWNER_VALUE}', *(f'{names[key]}={value}' for key, value in wanted.items())]
        return {'label': pairs}
