"""What a tour's progress looks like on the wire."""

from __future__ import annotations

from rest_framework import serializers

from apps.users.models import UserTourProgress

__all__ = ['UserTourProgressSerializer', 'TourProgressWriteSerializer']


class UserTourProgressSerializer(serializers.ModelSerializer):
    is_done = serializers.BooleanField(read_only=True)

    class Meta:
        model = UserTourProgress
        fields = [
            'tour_key',
            'step_index',
            'finished_at',
            'skipped_at',
            'is_done',
            'updated_at',
        ]
        read_only_fields = fields


class TourProgressWriteSerializer(serializers.Serializer):
    """One write covers all three states. The client sends where it is
    on every step, and the same shape says "and that was the last one"
    or "and they closed it" — so a tour never needs two calls to
    finish, and a closed tab leaves the step it reached behind.

    One field rather than two flags: the endings are alternatives, and
    a pair of booleans lets a caller assert both, or accidentally
    un-finish a finished tour by sending the other one false."""

    step_index = serializers.IntegerField(min_value=0, max_value=1000)
    ending = serializers.ChoiceField(
        choices=['finished', 'skipped'],
        required=False,
        allow_blank=True,
        default='',
        help_text='How the tour stopped. Blank while it is part-way.',
    )
