"""Findings to mute, or to open again."""

from __future__ import annotations

from rest_framework import serializers

from apps.security.serializers.finding_ids import FindingIdsSerializer

__all__ = ['MuteFindingsSerializer']


class MuteFindingsSerializer(FindingIdsSerializer):
    muted = serializers.BooleanField(help_text='True mutes them; false opens them again.')
    note = serializers.CharField(required=False, allow_blank=True, max_length=1000, help_text='Why they are muted. Optional.')
