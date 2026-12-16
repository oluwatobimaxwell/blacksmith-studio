from rest_framework import serializers

__all__ = ['TaskMoveInputSerializer']


class TaskMoveInputSerializer(serializers.Serializer):
    """Body for `POST /tasks/<id>/move/`: the sprint the ticket goes to."""

    sprint_id = serializers.UUIDField()
