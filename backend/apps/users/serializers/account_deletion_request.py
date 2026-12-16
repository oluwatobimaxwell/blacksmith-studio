"""Asking for one's own account to be deleted."""

from __future__ import annotations

from rest_framework import serializers

from apps.users.models import LeaveReason
from apps.users.models.account_exit_feedback import MAX_DETAILS_LENGTH


class AccountDeletionRequestSerializer(serializers.Serializer):
    reason = serializers.ChoiceField(choices=LeaveReason.choices)
    #: Required with "Something else"; anything more they want to say otherwise.
    details = serializers.CharField(max_length=MAX_DETAILS_LENGTH, required=False, allow_blank=True, default='')
    #: The address they sign in with, typed to show they mean it.
    confirm_email = serializers.CharField(max_length=254)
