"""Serializers for the org dashboard's member reads — a row of the
roster, and the roster in numbers.

Plain (non-model) serializers: the rows are enrollments with the
window annotated onto them, and `state` is decided by the database so
the filter, the counts and the rows can never disagree about what
somebody is.
"""

from __future__ import annotations

from rest_framework import serializers

from apps.organizations.serializers.member_project_ref import MemberProjectRefSerializer
from apps.organizations.serializers.member_row import MemberRowSerializer


class MemberActivityProjectSerializer(MemberProjectRefSerializer):
    level = serializers.IntegerField(allow_null=True)


class MemberActivitySerializer(MemberRowSerializer):
    """One member of the organisation, with what they spent and where they stand.

    `calls` and `credits` are the window, and they are spend rather
    than work: the EM summarises anyone holding an open ticket
    overnight and bills it to them, so a week of silence can still
    cost money."""

    calls = serializers.IntegerField()
    credits = serializers.IntegerField()
    previous_calls = serializers.IntegerField()
    previous_credits = serializers.IntegerField()
    level = serializers.IntegerField(allow_null=True)
    projects = MemberActivityProjectSerializer(many=True)


class MemberSummarySerializer(serializers.Serializer):
    """Every count the overview prints, aggregated by the database."""

    days = serializers.IntegerField()
    members = serializers.IntegerField()
    working = serializers.IntegerField()
    previously_working = serializers.IntegerField()
    attention = serializers.IntegerField()
    invited = serializers.IntegerField()
    never_started = serializers.IntegerField()
    quiet = serializers.IntegerField()
    calls = serializers.IntegerField()
    credits = serializers.IntegerField()
    previous_calls = serializers.IntegerField()
    previous_credits = serializers.IntegerField()
