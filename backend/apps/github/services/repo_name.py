from __future__ import annotations

import re

from rest_framework import serializers

from utils.refusal import Refusal

__all__ = ['RepoName', 'InvalidRepoNameError']


class InvalidRepoNameError(Refusal, ValueError):
    pass


class RepoName:
    #: What GitHub accepts in one path segment. Anything else it
    #: silently rewrites, so callers reject instead and let the reader
    #: see the name they will actually get.
    SEGMENT = r'[A-Za-z0-9._-]+'
    #: Stricter than `SEGMENT`, and deliberately so: GitHub accepts a
    #: leading dot or dash in a path it is reading back, and refuses
    #: one in a repository it is being asked to create. Naming a new
    #: repository is the only place that difference matters.
    NEW_SEGMENT = r'[A-Za-z0-9][A-Za-z0-9._-]{0,99}'
    _PATTERN = re.compile(rf'^{SEGMENT}/{SEGMENT}$')

    @classmethod
    def normalize(cls, raw: str) -> str:
        if raw is None:
            return ''
        value = raw.strip().lower()
        if not value:
            return ''
        if not cls._PATTERN.match(value):
            raise InvalidRepoNameError(
                'Expected "owner/repo" — letters, digits, dot, dash, '
                'underscore only.',
            )
        return value

    @classmethod
    def segment_pattern(cls) -> str:
        """For serializers validating a bare repo name (no owner)."""
        return rf'^{cls.SEGMENT}$'

    @classmethod
    def new_name_pattern(cls) -> str:
        """For anything about to ask GitHub to create a repository."""
        return rf'^{cls.NEW_SEGMENT}$'

    @classmethod
    def normalize_for_serializer(cls, raw: str) -> str:
        try:
            return cls.normalize(raw)
        except InvalidRepoNameError as exc:
            raise serializers.ValidationError(exc.said) from exc
