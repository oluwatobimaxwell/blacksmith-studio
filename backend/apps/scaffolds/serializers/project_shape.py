from __future__ import annotations

from rest_framework import serializers

from apps.scaffolds.serializers.stack_option import StackOptionSerializer

__all__ = ['ProjectShapeSerializer']


class ProjectShapeSerializer(StackOptionSerializer):
    """One shape a project can be built in.

    Carries which halves it writes, because the shape is not asked for
    directly any more: a reader picks a backend and a frontend, and the
    shape is whichever one has those halves. The client works backwards
    through these two flags rather than keeping its own copy of which
    shape means what.
    """

    has_backend = serializers.BooleanField()
    has_frontend = serializers.BooleanField()
