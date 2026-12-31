"""Wire shape for browsing the repository."""

from __future__ import annotations

from rest_framework import serializers

from apps.projects.models.enums.file_encoding import FileEncoding

__all__ = [
    'CodebaseDirListingSerializer',
    'CodebaseFileContentSerializer',
    'CodebaseSearchSerializer',
]


class _CodebaseDirEntrySerializer(serializers.Serializer):
    name = serializers.CharField()
    type = serializers.ChoiceField(choices=['file', 'dir'])
    size_bytes = serializers.IntegerField(min_value=0)


class CodebaseDirListingSerializer(serializers.Serializer):
    #: Relative to the repository root, and empty at the root itself.
    path = serializers.CharField(allow_blank=True)
    entries = _CodebaseDirEntrySerializer(many=True)
    #: The directory held more than we will send. Said out loud rather
    #: than showing a prefix as though it were the whole thing.
    truncated = serializers.BooleanField()


class CodebaseFileContentSerializer(serializers.Serializer):
    path = serializers.CharField()
    content = serializers.CharField(allow_blank=True)
    size_bytes = serializers.IntegerField(min_value=0)
    lines = serializers.IntegerField(min_value=0)
    #: `utf-8` for text; `base64` for an image, whose bytes `content` holds.
    encoding = serializers.ChoiceField(choices=FileEncoding.choices)
    #: The image's type, for an image; null for text.
    media_type = serializers.CharField(allow_null=True)
    #: The bytes' sha256, for text: what a save names as the version it was edited from.
    sha = serializers.CharField(allow_blank=True)


class _CodebaseLineMatchSerializer(serializers.Serializer):
    line = serializers.IntegerField(min_value=1)
    text = serializers.CharField(allow_blank=True)


class _CodebaseFileMatchesSerializer(serializers.Serializer):
    path = serializers.CharField()
    matches = _CodebaseLineMatchSerializer(many=True)
    #: The file had more matching lines than are listed.
    truncated = serializers.BooleanField()


class CodebaseSearchSerializer(serializers.Serializer):
    query = serializers.CharField()
    files = _CodebaseFileMatchesSerializer(many=True)
    total = serializers.IntegerField(min_value=0)
    #: There were more matching lines than are listed.
    truncated = serializers.BooleanField()
    #: `machine` when the ticket's running sandbox was searched; `branch` when its branch was; `default_branch` before.
    scope = serializers.ChoiceField(choices=['machine', 'branch', 'default_branch'])

