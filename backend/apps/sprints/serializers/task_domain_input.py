from rest_framework import serializers

from apps.sprints.models import TaskDomain

__all__ = ['TaskDomainInputSerializer']


class TaskDomainInputSerializer(serializers.Serializer):
    """Body for `POST /tasks/<id>/domain/`: the kind of work the task is."""

    domain = serializers.ChoiceField(choices=TaskDomain.choices)
