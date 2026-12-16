"""The reasons to pick from when leaving, and whether the account is set to go."""

from __future__ import annotations

from rest_framework import serializers

from apps.users.serializers.leave_reason_option import LeaveReasonOptionSerializer


class AccountDeletionStatusSerializer(serializers.Serializer):
    reasons = LeaveReasonOptionSerializer(many=True)
    #: When the account will be erased, or null when none is set.
    scheduled_for = serializers.DateTimeField(allow_null=True)
    grace_days = serializers.IntegerField()
