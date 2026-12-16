from enum import StrEnum


class SettingSource(StrEnum):
    """Where a value came from. The wizard shows a `SERVER` value as set
    by the server, and does not let it be changed there."""

    SERVER = 'server'
    SAVED = 'saved'
    DEFAULT = 'default'
