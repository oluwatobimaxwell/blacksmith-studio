"""A member on the Members page: who they are and how they stand, with their work: the task they are on now, and
what they finished and merged over the window. Nothing about spend or levels."""

from __future__ import annotations

from rest_framework import serializers

from apps.organizations.serializers.member_row import MemberRowSerializer
from apps.organizations.serializers.member_work.member_task import MemberTaskSerializer


class MemberWorkRowSerializer(MemberRowSerializer):
    current_task = MemberTaskSerializer(allow_null=True)
    tasks_done = serializers.IntegerField()
    prs_merged = serializers.IntegerField()
