"""`VersionOrder` — package versions in release order, not as text."""

from __future__ import annotations

from packaging.version import InvalidVersion, Version

__all__ = ['VersionOrder']


class VersionOrder:
    """`1.10.0` after `1.9.2`. A version that is not a plain release number sorts as text, below every one that is.
    The same rule as the security page's `nextFixedVersion`, so a ticket names the version its drawer shows."""

    @classmethod
    def upgrade_target(cls, current: str, fixed_in_each: list[list[str]]) -> str | None:
        """The release that clears every advisory with a fix: for each, the lowest fixed release past `current`; then
        the highest of those."""
        nexts = [cls._next(current, fixed_in) for fixed_in in fixed_in_each]
        return max((version for version in nexts if version), key=cls._key, default=None)

    @classmethod
    def _next(cls, current: str, fixed_in: list[str]) -> str | None:
        later = [version for version in fixed_in if cls._key(version) > cls._key(current)]
        return min(later, key=cls._key, default=None)

    @staticmethod
    def _key(version: str) -> tuple:
        try:
            return (1, Version(version), '')
        except InvalidVersion:
            return (0, Version('0'), version)
